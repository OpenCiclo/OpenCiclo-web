// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import XCTest

/// Uses the installed app on a simulator the way a person would, in "Only on this device"
/// mode: no account and no server. It checks what only a real WKWebView and real Swift can
/// show, and keeps a picture of every screen (docs/ios.md, "The simulator test").
final class SmokeTests: CicloTestCase {
    func test1FirstDays() throws {
        app.launch()

        // The page loads and the plugin answers (or this never gets past the first screen);
        // then the Keychain and the files keep the phrase and the diary.
        try signUp("Only on this device")
        picture("03-calendar")

        // Log today, then find it again after the app was killed.
        logToday()
        picture("06-logged")

        app.terminate()
        app.launch()
        XCTAssertTrue(tab("Calendar").waitForExistence(timeout: 20), "the diary opens by itself after a restart")
        picture("07-restarted")

        // Writing a note: the keyboard must leave the field in sight.
        tap(loggedToday())
        settle()
        page.textViews.firstMatch.tap()
        settle()
        picture("12-note-keyboard")
        page.textViews.firstMatch.typeText("Smoke test")
        tap(button("Save entry"))
        settle()

        tap(tab("Patterns"))
        settle()
        picture("08-patterns")
        tap(tab("Learn"))
        settle()
        picture("09-learn")
        page.swipeUp()
        settle()
        picture("10-learn-scrolled")
        tap(tab("Settings"))
        settle()
        picture("11-settings")
    }

    /// "Save to Files": both answers reach the page, and a second export works after the first.
    func test2Export() {
        // Apple's screen can stay blank the first time on a busy simulator: one more try.
        if !openSaveToFiles() {
            app.terminate()
            XCTAssertTrue(openSaveToFiles(), "the Save to Files screen")
        }
        picture("21-save-to-files")
        let cancel = app.buttons["Cancel"].firstMatch
        let back = app.navigationBars.buttons["BackButton"].firstMatch
        for _ in 0..<4 where !cancel.exists && back.exists {
            back.tap()
            settle()
        }
        tap(cancel)
        settle()
        XCTAssertFalse(page.staticTexts["File saved."].exists, "nothing was saved")

        tapInPage(button("Export JSON"))
        tap(button("Save on this phone"))
        tap(app.navigationBars.buttons["Save"].firstMatch)
        XCTAssertTrue(page.staticTexts["File saved."].waitForExistence(timeout: 20), "the page hears that it was saved")
        picture("22-saved")
    }

    private func openSaveToFiles() -> Bool {
        app.launch()
        tap(tab("Settings"))
        tapInPage(button("Backup"))
        tapInPage(button("Export JSON"))
        tap(button("Save on this phone"), "20-export-question")
        // By then the page's own "Cancel" is gone and Files has opened its last folder.
        guard app.navigationBars.buttons.firstMatch.waitForExistence(timeout: 60) else { return false }
        Thread.sleep(forTimeInterval: 5)
        return true
    }

    /// The system parts follow the appearance chosen in Settings, and an iPhone stays upright.
    func test3Look() {
        app.launch()
        tap(tab("Settings"))
        for (name, label) in [("30-night", "Night"), ("31-day", "Day"), ("32-system", "System")] {
            tapInPage(button(label))
            settle()
            picture(name)
        }
        XCUIDevice.shared.orientation = .landscapeLeft
        settle()
        XCTAssertLessThan(app.frame.width, app.frame.height, "upright")
        picture("33-turned")
        XCUIDevice.shared.orientation = .portrait
    }

    /// The lock with Face ID: turning it on asks, and so does the next start.
    func test4Lock() {
        app.launch()
        tap(tab("Settings"))
        tapInPage(button("Where your diary is stored"))
        let lock = pressable(NSPredicate(format: "label BEGINSWITH %@", "Lock with Face ID or passcode"))
        tapInPage(lock)
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let question = springboard.alerts.firstMatch
        if question.waitForExistence(timeout: 10) {
            picture("40-face-id-question")
            question.buttons.element(boundBy: question.buttons.count - 1).tap()
        }
        face()
        settle()
        picture("41-lock-on")
        XCTAssertEqual(lock.value as? String, "1", "the lock is on")

        app.terminate()
        app.launch()
        settle()
        picture("42-locked")
        XCTAssertFalse(tab("Calendar").exists, "nothing opens before Face ID")
        face()
        XCTAssertTrue(tab("Calendar").waitForExistence(timeout: 20), "the diary opens after Face ID")
        picture("43-unlocked")
    }

    /// The temperature chart shows the day under the finger all along a drag. A finger never
    /// moves in a straight line: iOS takes the first point it drifts up or down for the start of
    /// a scroll, and the reading must go on after that.
    func test3TemperatureTouch() {
        app.launch()
        // One cycle with two readings, on its first two days: test1FirstDays logged bleeding today.
        logTemperature(daysAgo: 1, fahrenheit: "97.7", celsius: "36.5", bleeding: true)
        logTemperature(daysAgo: 0, fahrenheit: "98.6", celsius: "37", bleeding: false)
        tap(tab("Patterns"))
        settle()
        let chart = page.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Temperature by cycle day")).firstMatch
        XCTAssertTrue(chart.waitForExistence(timeout: 10), "the chart")
        for _ in 0..<12 where chart.frame.maxY > app.frame.maxY - 160 { page.swipeUp(velocity: .slow) }
        settle()

        // The degrees take 44 points on the left, then 28 days share the rest. Past the second
        // day the last reading is the nearest one, so only a drag that is followed to its end
        // gets back to the first.
        let height = chart.frame.minY + 80
        let first = CGPoint(x: chart.frame.minX + 47, y: height)
        let last = CGPoint(x: chart.frame.maxX - 10, y: height)
        place(first).tap()
        let firstDay = reading(over: chart)
        picture("35-temperature-first-day")
        place(last).tap()
        let lastDay = reading(over: chart)
        XCTAssertNotEqual(firstDay, lastDay, "each day has its own reading")
        // A quick drag and one as slow as reading the chart: a slow one gives WebKit time to
        // take the finger for a scroll. Up and down in points, over a drag of the whole chart.
        let ways: [(String, Double, XCUIGestureVelocity)] = [
            ("straight", 0, .fast), ("down", 40, .fast), ("up", -40, .fast), ("a little down", 12, .fast),
            ("slowly straight", 0, 160), ("slowly down", 40, 160), ("slowly up", -40, 160), ("slowly a little down", 12, 160),
        ]
        continueAfterFailure = true
        for (name, drift, velocity) in ways {
            place(last).tap()
            XCTAssertEqual(reading(over: chart), lastDay, "from the last day, \(name)")
            slide(from: last, to: CGPoint(x: first.x - 15, y: height + drift), velocity)
            let shown = reading(over: chart)
            if shown != firstDay { picture("36-temperature-lost") }
            XCTAssertEqual(shown, firstDay, "to the first day, \(name)")
        }

        // A drag up over the chart still scrolls the page.
        let before = chart.frame.minY
        slide(from: CGPoint(x: chart.frame.midX, y: height), to: CGPoint(x: chart.frame.midX + 10, y: height - 160))
        settle()
        XCTAssertLessThan(chart.frame.minY, before - 10, "the page scrolls")
    }

    private func logTemperature(daysAgo: Int, fahrenheit: String, celsius: String, bleeding: Bool) {
        let calendar = Calendar.current
        let day = calendar.date(byAdding: .day, value: -daysAgo, to: Date())!
        let monthBefore = !calendar.isDate(day, equalTo: Date(), toGranularity: .month)
        if monthBefore {
            tap(button("Previous month"))
            settle()
        }
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US")
        format.dateFormat = "MMMM d"
        tap(pressable(NSPredicate(format: "label BEGINSWITH %@", format.string(from: day))))
        if bleeding { tap(button("Medium")) }
        let field = page.textFields.matching(NSPredicate(format: "label BEGINSWITH %@", "Temperature in")).firstMatch
        tapInPage(field)
        settle()
        field.typeText(field.label.contains("F") ? fahrenheit : celsius)
        tap(button("Save entry"))
        settle()
        if monthBefore {
            tap(button("Next month"))
            settle()
        }
    }

    /// What the chart and the line of text over it show. That line is for the eyes only (a
    /// screen reader has the table), so the test compares pictures of it.
    private func reading(over chart: XCUIElement) -> Data? {
        Thread.sleep(forTimeInterval: 0.6)
        let image = XCUIScreen.main.screenshot().image
        let area = CGRect(x: chart.frame.minX, y: chart.frame.minY - 28, width: chart.frame.width, height: chart.frame.height + 28)
        let pixels = area.applying(CGAffineTransform(scaleX: image.scale, y: image.scale)).integral
        return image.cgImage?.cropping(to: pixels).flatMap { UIImage(cgImage: $0).pngData() }
    }

    private func place(_ point: CGPoint) -> XCUICoordinate {
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: point.x, dy: point.y))
    }

    private func slide(from start: CGPoint, to end: CGPoint, _ velocity: XCUIGestureVelocity = .fast) {
        place(start).press(forDuration: 0.03, thenDragTo: place(end), withVelocity: velocity, thenHoldForDuration: 0)
    }
}
