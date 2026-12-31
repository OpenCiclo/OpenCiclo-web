// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import XCTest

/// Drives the installed app by what a person reads on the screen (the English texts of
/// apps/web/lib/i18n.ts). Every diary and phrase is made up and dies with the simulator.
/// Even so, no step prints or photographs the 12 words (smoke.sh cleans what XCTest logs).
class CicloTestCase: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.openciclo.app")
    var page: XCUIElement { app.webViews.firstMatch }
    /// The 12 words are on the screen: a failure there keeps no picture.
    private var phraseShown = false

    override func setUp() {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"]
    }

    /// Any failure leaves the screen it happened on, and what the page offered there.
    override func record(_ issue: XCTIssue) {
        if !phraseShown { picture("failed-\(name.filter(\.isLetter))") }
        print(covered(app.debugDescription))
        super.record(issue)
    }

    /// The same text without anything that could be one of the 12 words.
    private func covered(_ tree: String) -> String {
        phraseShown ? tree.replacingOccurrences(of: "[a-z]", with: "x", options: .regularExpression) : tree
    }

    /// From the first screen to the calendar, with a new phrase. `kind` is the button that
    /// says where the diary goes. Returns the words, by number.
    @discardableResult
    func signUp(_ kind: String, offeringToManager: Bool = false) throws -> [Int: String] {
        // The first start of a new simulator can take a minute on a busy machine.
        _ = button("Create account").waitForExistence(timeout: 120)
        tap(button("Create account"), "00-welcome")
        let consent = page.switches.firstMatch.waitForExistence(timeout: 10) ? page.switches.firstMatch : page.checkBoxes.firstMatch
        XCTAssertTrue(consent.waitForExistence(timeout: 5), "the consent box")
        consent.tap()
        picture("01-consent")
        tap(button(kind))
        tap(button("Generate phrase"))
        let words = try phrase()
        if offeringToManager { offerToManager() }
        tap(button("Continue"))
        let asked = try XCTUnwrap(askedWord(), "the question about one word")
        phraseShown = false
        let field = page.textFields.firstMatch
        field.tap()
        settle()
        picture("02-keyboard")
        field.typeText(try XCTUnwrap(words[asked]) + "\n")
        XCTAssertTrue(tab("Calendar").waitForExistence(timeout: 20), "the calendar")
        return words
    }

    /// Something to press, by its name. A button that says whether it is on
    /// (`aria-pressed`) can reach iOS as a switch.
    func button(_ label: String) -> XCUIElement {
        pressable(NSPredicate(format: "label == %@", label))
    }

    func pressable(_ name: NSPredicate) -> XCUIElement {
        let kinds: [XCUIElement.ElementType] = [.button, .switch, .toggle, .checkBox, .radioButton]
        let kind = NSPredicate(format: "elementType IN %@", kinds.map { NSNumber(value: $0.rawValue) })
        return page.descendants(matching: .any)
            .matching(NSCompoundPredicate(andPredicateWithSubpredicates: [name, kind])).firstMatch
    }

    func tab(_ label: String) -> XCUIElement {
        page.links.matching(NSPredicate(format: "label == %@", label)).firstMatch
    }

    /// iOS may offer to keep a password it saw typed.
    func refuseToSavePassword() {
        for owner in [app, XCUIApplication(bundleIdentifier: "com.apple.springboard")] {
            let no = owner.buttons["Not Now"].firstMatch
            if no.waitForExistence(timeout: 2) { no.tap() }
        }
    }

    /// Hands the 12 words to the password manager of iOS: whatever it does with them, the page
    /// must hear back. A simulator cannot keep them: its app carries no Apple team, so the
    /// website that Ciclo saves under does not know it.
    private func offerToManager() {
        tap(button("Save in the password manager"))
        refuseToSavePassword()
        let answers = [
            "It was not saved in the password manager.",
            "Passed to the password manager. Ciclo cannot see whether it was kept: check it there.",
        ]
        XCTAssertTrue(says(oneOf: answers), "the page hears back from the password manager")
    }

    /// Whether the page shows one of these texts, and which one in the log.
    func says(oneOf texts: [String], within seconds: TimeInterval = 20) -> Bool {
        let any = page.staticTexts.matching(NSPredicate(format: "label IN %@", texts)).firstMatch
        guard any.waitForExistence(timeout: seconds) else { return false }
        print("The page says: \(any.label)")
        return true
    }

    /// `waitForExistence` first looks after a second. This looks at once, and waits only for
    /// what is not there yet or still moves.
    func appears(_ element: XCUIElement, within seconds: TimeInterval) -> Bool {
        if element.exists {
            let place = element.frame
            Thread.sleep(forTimeInterval: 0.1)
            if element.exists && element.frame == place { return true }
        }
        return element.waitForExistence(timeout: seconds)
    }

    func tap(_ element: XCUIElement, _ name: String? = nil, file: StaticString = #filePath, line: UInt = #line) {
        guard appears(element, within: 20) else {
            return XCTFail("not on the screen: \(element)", file: file, line: line)
        }
        if let name { picture(name) }
        closeKeyboard(over: element)
        let middle = CGPoint(x: element.frame.midX, y: element.frame.midY)
        if app.frame.contains(middle) {
            // Where a finger would go. XCTest's own tap asks WebKit first, which can answer for
            // the page that scrolled under the tab bar, or not at all.
            element.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        } else {
            element.tap() // Scrolls to it first: it is further down the page.
        }
    }

    /// "Done", when the keyboard covers what comes next. The bar that holds "Done" covers the
    /// page too, and takes the taps meant for it. It sits right on the keys, or higher: a
    /// password field has a bar of suggestions in between.
    private func closeKeyboard(over element: XCUIElement) {
        let keyboard = app.keyboards.firstMatch
        guard keyboard.exists else { return }
        let done = app.buttons["Done"].firstMatch
        let top = done.exists ? min(keyboard.frame.minY, done.frame.minY) : keyboard.frame.minY
        guard element.frame.maxY > top - 20 else { return }
        if done.exists { done.tap() }
        settle()
    }

    /// Taps something in a page that scrolls under the tab bar, once it is clear of the bar.
    func tapInPage(_ element: XCUIElement, _ name: String? = nil, file: StaticString = #filePath, line: UInt = #line) {
        _ = appears(element, within: 20)
        for _ in 0..<12 where element.exists {
            let middle = element.frame.midY
            if middle > app.frame.maxY - 140 {
                page.swipeUp(velocity: .slow)
            } else if middle < 120 {
                page.swipeDown(velocity: .slow)
            } else {
                break
            }
        }
        tap(element, name, file: file, line: line)
    }

    /// A face the simulator accepts (smoke.sh enrolls it).
    func face() {
        Thread.sleep(forTimeInterval: 2)
        let name = CFNotificationName("com.apple.BiometricKit_Sim.pearl.match" as CFString)
        CFNotificationCenterPostNotification(CFNotificationCenterGetDarwinNotifyCenter(), name, nil, nil, true)
        Thread.sleep(forTimeInterval: 2)
    }

    /// The page animates its screens in.
    func settle() {
        Thread.sleep(forTimeInterval: 1.5)
    }

    func picture(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    /// The calendar's button for today: "December 25".
    func today() -> String {
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US")
        format.dateFormat = "MMMM d"
        return format.string(from: Date())
    }

    /// The calendar's button for today, once it has bleeding.
    func loggedToday() -> XCUIElement {
        pressable(NSPredicate(format: "label BEGINSWITH %@ AND label CONTAINS %@", today(), "Bleeding"))
    }

    /// Logs bleeding today: the start of a period.
    func logToday() {
        tap(pressable(NSPredicate(format: "label BEGINSWITH %@", today())))
        tap(button("Medium"), "05-day-sheet")
        tap(button("Save entry"))
        settle()
    }

    /// Every text of the page in one line: one sentence can reach iOS in several pieces.
    func visibleText() -> String {
        let tree = app.debugDescription
        guard let label = try? NSRegularExpression(pattern: "label: '([^']*)'") else { return "" }
        return label.matches(in: tree, range: NSRange(tree.startIndex..., in: tree))
            .compactMap { Range($0.range(at: 1), in: tree).map { String(tree[$0]) } }
            .joined(separator: " ")
    }

    /// Which word the app asks for ("Word 4").
    private func askedWord() -> Int? {
        for _ in 0..<10 {
            let text = visibleText()
            if let found = text.range(of: #"Word\s+\d+"#, options: .regularExpression) {
                return Int(text[found].filter(\.isNumber))
            }
            Thread.sleep(forTimeInterval: 1)
        }
        return nil
    }

    /// The words on screen, by number. Kept in memory only.
    func phrase() throws -> [Int: String] {
        phraseShown = true
        XCTAssertTrue(button("Continue").waitForExistence(timeout: 10), "the phrase")
        settle()
        let text = visibleText()
        let pattern = try NSRegularExpression(pattern: #"(?<!\d)(\d{1,2})\s*\.\s*([a-z]{3,8})\b"#)
        var words: [Int: String] = [:]
        for match in pattern.matches(in: text, range: NSRange(text.startIndex..., in: text)) {
            guard let number = Range(match.range(at: 1), in: text), let word = Range(match.range(at: 2), in: text) else { continue }
            words[Int(text[number]) ?? 0] = String(text[word])
        }
        XCTAssertEqual(words.count, 12, "twelve words on screen")
        return words
    }
}
