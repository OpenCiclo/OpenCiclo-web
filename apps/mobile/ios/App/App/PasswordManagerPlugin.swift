// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import AuthenticationServices
import Capacitor
import Foundation
import Security
import UIKit

/// Hands the 12-word phrase, or an email and its password, to the password manager the
/// person uses, and gets them back at sign-in. The iOS twin of PasswordManagerPlugin.java
/// (apps/mobile/android): same methods, same error codes. Only when the person asks: the web
/// side (apps/web/lib/client/password-manager.ts) calls it from the tap on a button, never on
/// its own.
///
/// iOS keeps passwords by website, not by app. Ciclo may use those of its own website because
/// App.entitlements names the site and the site names the app
/// (apps/web/public/.well-known/apple-app-site-association). Without both, nothing is saved
/// and nothing is found.
///
/// Never log the phrase, the password, or what the errors say.
@objc(PasswordManagerPlugin)
public class PasswordManagerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PasswordManagerPlugin"
    public let jsName = "PasswordManager"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise)
    ]

    /// The person closed the sheet.
    private static let cancelled = "CANCELLED"
    /// No password manager took the request.
    private static let noManager = "NO_MANAGER"
    /// The managers hold nothing for Ciclo.
    private static let nothingSaved = "NOTHING_SAVED"
    private static let failed = "FAILED"
    /// With www: openciclo.com redirects there, and Apple does not accept a redirect.
    private static let website = "www.openciclo.com"

    /// The request on show, kept until it answers: the system does not hold on to it.
    private var request: SavedEntryRequest?

    /// { available }: whether to offer it at all. Every iOS that runs Ciclo can do it.
    @objc func status(_ call: CAPPluginCall) {
        call.resolve(["available": true])
    }

    /// Offers { id, password } to the password manager. From iOS 26.2 on, it resolves too when
    /// the person says "Not Now": Apple does not tell the app, so the page must not say "saved".
    @objc func save(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty,
              let password = call.getString("password"), !password.isEmpty else {
            call.reject("Nothing to save", "INVALID_ARGUMENT")
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let window = self?.bridge?.viewController?.view.window else {
                call.reject("Not saved", Self.failed)
                return
            }
            if #available(iOS 26.2, *) {
                Task { @MainActor in
                    do {
                        try await ASCredentialDataManager().save(
                            password: ASPasswordCredential(user: id, password: password),
                            for: ASAutoFillURLScope(host: Self.website),
                            anchor: window
                        )
                        call.resolve()
                    } catch {
                        call.reject("Not saved", Self.code(of: error))
                    }
                }
            } else {
                SecAddSharedWebCredential(Self.website as CFString, id as CFString, password as CFString) { error in
                    guard let error else {
                        call.resolve()
                        return
                    }
                    call.reject("Not saved", CFErrorGetCode(error) == Int(errSecUserCanceled) ? Self.cancelled : Self.failed)
                }
            }
        }
    }

    /// Asks for something saved for Ciclo. Resolves { id, password }, the one the person picked.
    @objc func read(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self, self.request == nil, let window = self.bridge?.viewController?.view.window else {
                call.reject("Not read", Self.failed)
                return
            }
            let request = SavedEntryRequest(window: window) { [weak self] answer in
                self?.request = nil
                switch answer {
                case .entry(let saved):
                    call.resolve(["id": saved.user, "password": saved.password])
                case .nothingShown:
                    call.reject("Not read", Self.nothingSaved)
                case .failure(let error):
                    call.reject("Not read", Self.code(of: error))
                }
            }
            self.request = request
            request.start()
        }
    }

    private static func code(of error: Error) -> String {
        switch (error as? ASAuthorizationError)?.code {
        case .canceled: return cancelled
        case .notHandled: return noManager
        default: return failed
        }
    }
}

/// One question to the system: which saved password does the person want to use?
private final class SavedEntryRequest: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    enum Answer {
        case entry(ASPasswordCredential)
        /// The system said "canceled" without having asked anyone.
        case nothingShown
        case failure(Error)
    }

    /// Nobody reads a sheet and closes it in less than this.
    private static let shortestRefusal: TimeInterval = 0.8

    private let window: UIWindow
    private let answer: (Answer) -> Void
    private var controller: ASAuthorizationController?
    private var started = Date()
    /// Whether something of the system came up in front of the app since the start.
    private var sheetSeen = false

    init(window: UIWindow, answer: @escaping (Answer) -> Void) {
        self.window = window
        self.answer = answer
        super.init()
        NotificationCenter.default.addObserver(
            self, selector: #selector(sheetCameUp), name: UIApplication.willResignActiveNotification, object: nil
        )
    }

    func start() {
        let controller = ASAuthorizationController(authorizationRequests: [ASAuthorizationPasswordProvider().createRequest()])
        controller.delegate = self
        controller.presentationContextProvider = self
        self.controller = controller
        started = Date()
        controller.performRequests()
    }

    @objc private func sheetCameUp() {
        sheetSeen = true
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        window
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let saved = authorization.credential as? ASPasswordCredential else {
            answer(.failure(ASAuthorizationError(.invalidResponse)))
            return
        }
        answer(.entry(saved))
    }

    /// iOS answers "canceled" both when the person closes the sheet and when there is nothing to
    /// show in one. The page says nothing in the first case and has to say so in the second.
    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let canceled = (error as? ASAuthorizationError)?.code == .canceled
        let tooQuick = Date().timeIntervalSince(started) < Self.shortestRefusal
        answer(canceled && !sheetSeen && tooQuick ? .nothingShown : .failure(error))
    }
}
