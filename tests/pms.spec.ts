import { expect, test } from "@playwright/test"

test("PMS end-to-end lifecycle persisted in MongoDB", async ({
  page,
  request,
}) => {
  const resetRes = await request.post("http://127.0.0.1:4000/api/pms/reset")
  expect(resetRes.ok()).toBe(true)

  await page.goto("/")
  await expect(page).toHaveURL(/\/pms\/room-matrix$/)
  await expect(
    page.getByRole("heading", {
      name: "Ma trận phòng trực quan",
      exact: true,
    })
  ).toBeVisible()

  for (const navTitle of [
    "Sơ đồ phòng",
    "Đặt phòng & Lễ tân",
    "Buồng phòng",
    "Dịch vụ & Hóa đơn",
    "Kho vật tư",
    "Báo cáo & Chỉ số",
  ]) {
    await expect(
      page.getByRole("link", { name: navTitle, exact: true })
    ).toBeVisible()
  }

  // 1. Walk-in Check-in on P.101 from Room Matrix (persisted in MongoDB).
  await page
    .getByRole("button", { name: /Phòng 101 - Trống sẵn sàng/i })
    .click()
  await page.getByRole("button", { name: /Nhận phòng ngay/i }).click()
  await page.getByLabel("Họ và tên khách *").fill("Nguyễn Văn An")
  await page.getByLabel("Số điện thoại *").fill("0901234567")
  await page.getByLabel("CCCD / Hộ chiếu *").fill("079099001122")
  await page.getByRole("button", { name: "Xác nhận Check-in" }).click()
  await expect(page.getByRole("dialog")).not.toBeVisible()

  // Reload page to confirm data actually comes from MongoDB, not local memory.
  await page.reload()
  const room101Card = page.getByRole("button", {
    name: /Phòng 101 - Đang có khách/i,
  })
  await expect(room101Card).toBeVisible()
  await expect(room101Card).toContainText("Nguyễn Văn An")

  // 2. Charge a service to P.101 in Folio Services module.
  await page.getByRole("link", { name: "Dịch vụ & Hóa đơn", exact: true }).click()
  await expect(page).toHaveURL(/\/pms\/folio-services$/)
  await page.getByLabel("Phòng đang lưu trú").selectOption({
    label: "P.101 · Nguyễn Văn An",
  })
  await page.getByRole("button", { name: "Ghi nợ ngay" }).click()
  await expect(page.getByText("Ghi nợ phòng").first()).toBeVisible()

  // 3. Check-out P.101 via Master Folio in Reservations module.
  await page
    .getByRole("link", { name: "Đặt phòng & Lễ tân", exact: true })
    .click()
  await expect(page).toHaveURL(/\/pms\/reservations$/)
  const guestRow = page.locator("tr", { hasText: "Nguyễn Văn An" })
  await guestRow.getByRole("button", { name: "Check-out" }).click()
  await expect(page.getByRole("dialog")).toContainText("Master Folio")
  await expect(page.getByRole("dialog")).toContainText("Nước khoáng Evian")
  await page
    .getByRole("button", { name: "Xác nhận thu tiền & Check-out" })
    .click()
  await expect(page.getByRole("dialog")).not.toBeVisible()

  // 4. Verify auto-created Housekeeping task for P.101 and complete it.
  await page.getByRole("link", { name: "Buồng phòng", exact: true }).click()
  await expect(page).toHaveURL(/\/pms\/housekeeping$/)
  const hkRow = page.locator("tr", { hasText: "P.101" }).first()
  await expect(hkRow).toBeVisible()
  await hkRow.getByRole("button", { name: "Hoàn tất" }).click()

  await page
    .getByRole("link", { name: "Đồ thất lạc (Lost & Found)", exact: true })
    .click()
  await expect(page).toHaveURL(/\/pms\/housekeeping\/lost-found$/)
  await expect(page.getByText("Sạc dự phòng Anker")).toBeVisible()

  // 5. Verify Amenities Inventory & Movements log.
  await page.getByRole("link", { name: "Kho vật tư", exact: true }).click()
  await expect(page).toHaveURL(/\/pms\/amenities$/)
  await expect(page.getByText("Bộ khăn tắm Cotton 100%")).toBeVisible()
  await page.getByRole("button", { name: /Lịch sử Xuất – Nhập/i }).click()
  await expect(
    page.getByText(/Xuất định mức dọn phòng 101/i).first()
  ).toBeVisible()

  // 6. Verify Analytics KPIs and P.101 returned to Available on Room Matrix.
  await page.getByRole("link", { name: "Báo cáo & Chỉ số", exact: true }).click()
  await expect(page).toHaveURL(/\/pms\/analytics$/)
  await expect(page.getByText("Occupancy Rate (Tỷ lệ lấp đầy)")).toBeVisible()
  await expect(page.getByText("RevPAR (Doanh thu / Phòng)")).toBeVisible()

  await page.getByRole("link", { name: "Sơ đồ phòng", exact: true }).click()
  await expect(
    page.getByRole("button", { name: /Phòng 101 - Trống sẵn sàng/i })
  ).toBeVisible()
})

test("PMS mobile viewport has no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/pms/room-matrix")
  await expect(
    page.getByRole("heading", {
      name: "Ma trận phòng trực quan",
      exact: true,
    })
  ).toBeVisible()
  const fitsViewport = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  )
  expect(fitsViewport).toBe(true)
})

test("PMS desktop 1440px layout has wide container, zero card overlap, and zero table overflow", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/pms/room-matrix")
  await expect(
    page.getByRole("button", { name: /Phòng 101/i })
  ).toBeVisible()

  const layoutCheck = await page.evaluate(() => {
    const section = document.querySelector("main section")
    const sectionWidth = section ? section.getBoundingClientRect().width : 0
    const cards = Array.from(
      document.querySelectorAll('button[aria-label^="Phòng "]')
    )
    const badgeOverflows = cards.filter((card) => {
      const cardRect = card.getBoundingClientRect()
      return Array.from(card.querySelectorAll("*")).some((child) => {
        const rect = child.getBoundingClientRect()
        return (
          rect.right > cardRect.right + 1 || rect.left < cardRect.left - 1
        )
      })
    }).length
    return { sectionWidth, cardCount: cards.length, badgeOverflows }
  })

  expect(layoutCheck.sectionWidth).toBeGreaterThan(1200)
  expect(layoutCheck.cardCount).toBe(18)
  expect(layoutCheck.badgeOverflows).toBe(0)
  await page.screenshot({
    path: testInfo.outputPath("desktop-room-matrix.png"),
    fullPage: true,
  })

  for (const path of [
    "/pms/reservations",
    "/pms/housekeeping",
    "/pms/folio-services",
    "/pms/amenities",
    "/pms/analytics",
  ]) {
    await page.goto(path)
    await expect(page.locator("main h1")).toBeVisible()
    const tableOverflow = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("div.overflow-x-auto")).some(
        (box) => box.scrollWidth > box.clientWidth + 1
      )
    })
    expect(tableOverflow).toBe(false)
  }
})
