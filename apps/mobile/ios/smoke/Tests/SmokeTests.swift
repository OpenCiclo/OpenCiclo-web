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

    /// The months turn with a sideways swipe. A finger never moves in a straight line: iOS takes
    /// the first point it drifts up or down for the start of a scroll, and that must not end it.
    func test3MonthSwipe() {
        app.launch()
        XCTAssertTrue(page.staticTexts[month(0)].waitForExistence(timeout: 20), "this month")
        settle()
        // Up and down in points, over a swipe about 240 points wide.
        for (name, drift) in [("straight", 0.0), ("down", 40.0), ("up", -40.0), ("a little down", 12.0)] {
            swipeMonth(toNext: true, drift: drift)
            XCTAssertTrue(page.staticTexts[month(1)].waitForExistence(timeout: 3), "the next month, \(name)")
            swipeMonth(toNext: false, drift: drift)
            XCTAssertTrue(page.staticTexts[month(0)].waitForExistence(timeout: 3), "back to this month, \(name)")
        }
        // One after the other, faster than the months land.
        for _ in 0..<3 { swipeMonth(toNext: true, drift: 25) }
        XCTAssertTrue(page.staticTexts[month(3)].waitForExistence(timeout: 3), "three months on")
        picture("34-three-months-on")
        for _ in 0..<3 { swipeMonth(toNext: false, drift: 25) }
        XCTAssertTrue(page.staticTexts[month(0)].waitForExistence(timeout: 3), "and back")

        // A drag up still scrolls the page, and leaves the month alone.
        let title = page.staticTexts[month(0)].firstMatch
        let before = title.frame.minY
        drag(from: CGVector(dx: 0.5, dy: 0.7), by: CGVector(dx: 20, dy: -160))
        settle()
        XCTAssertLessThan(title.frame.minY, before - 10, "the page scrolls")
        XCTAssertTrue(title.exists, "the same month")
    }

    /// The calendar's title `ahead` months from now: "December 2026".
    private func month(_ ahead: Int) -> String {
        let calendar = Calendar(identifier: .gregorian)
        let first = calendar.date(from: calendar.dateComponents([.year, .month], from: Date()))!
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US")
        format.dateFormat = "MMMM yyyy"
        return format.string(from: calendar.date(byAdding: .month, value: ahead, to: first)!)
    }

    private func swipeMonth(toNext: Bool, drift: Double) {
        // Over the weeks, wherever the card is on this iPhone.
        let row = pressable(NSPredicate(format: "label BEGINSWITH %@", "Next month")).frame.maxY + 150
        drag(
            from: CGVector(dx: toNext ? 0.8 : 0.2, dy: row / app.frame.height),
            by: CGVector(dx: toNext ? -240 : 240, dy: drift)
        )
    }

    private func drag(from start: CGVector, by path: CGVector) {
        let finger = app.coordinate(withNormalizedOffset: start)
        finger.press(forDuration: 0.03, thenDragTo: finger.withOffset(path), withVelocity: .fast, thenHoldForDuration: 0)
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
}
