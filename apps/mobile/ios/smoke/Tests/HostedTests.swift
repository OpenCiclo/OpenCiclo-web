// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import XCTest

/// A 12-word account, from sign-up to deletion, against the server the app was exported for:
/// one on this Mac (docs/ios.md, "The simulator test"). It covers what the on-device test
/// cannot: native HTTP, the session cookie, both sign-in signatures (Ed25519 and ML-DSA-65)
/// in WebKit, and the phrase kept by the Keychain.
/// It creates an account: never run it against the real host.
final class HostedTests: CicloTestCase {
    func testAccount() throws {
        app.launch()
        let words = try signUp("Super private mode", offeringToManager: true)
        logToday()
        picture("50-hosted-logged")

        app.terminate()
        app.launch()
        XCTAssertTrue(tab("Calendar").waitForExistence(timeout: 30), "still signed in after a restart")
        XCTAssertTrue(loggedToday().waitForExistence(timeout: 10), "the day is still there")
        picture("51-hosted-restarted")

        tap(tab("Settings"))
        tapInPage(button("Sign out on this device"))
        tap(button("I already have an account"), "52-signed-out")
        tap(button("Super private mode"))
        tap(button("Use the one saved in the manager"))
        XCTAssertTrue(says(oneOf: ["Nothing was chosen in the password manager, or it has nothing saved for Ciclo."]), "nothing to offer, and it says so")
        picture("53-nothing-saved")
        let field = page.secureTextFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 10), "the phrase field")
        field.tap()
        field.typeText((1...12).compactMap { words[$0] }.joined(separator: " "))
        tap(button("Sign in"))
        refuseToSavePassword()
        XCTAssertTrue(tab("Calendar").waitForExistence(timeout: 30), "signed in with the 12 words")
        settle()
        picture("54-signed-in")
        XCTAssertTrue(loggedToday().waitForExistence(timeout: 10), "the diary came back from the server")

        tap(tab("Settings"))
        settle()
        picture("55-hosted-settings")
        tapInPage(button("Delete account and diary"))
        settle()
        picture("56-delete-question")
        tap(button("Delete"))
        XCTAssertTrue(button("Create account").waitForExistence(timeout: 30), "back at the first screen")
        picture("57-deleted")
    }
}
