# Release checklist

This project uses the same GitHub Actions workflow for release candidates and published releases. A manual run builds downloadable artifacts without publishing; pushing a matching version tag publishes them. Artifact access follows the repository's visibility and GitHub permissions.

## 1. Prepare the source

- [ ] Confirm `package.json` and `package-lock.json` contain the intended version, currently `1.2.0`.
- [ ] Review `git status` and the complete diff; do not include generated `release-builds/` or secrets.
- [ ] Run `npm ci` from a clean dependency state.
- [ ] Run `npm run check` and confirm all tests pass.
- [ ] Run `npm run audit` and resolve any reported vulnerability before release.
- [ ] Launch the local app and complete the macOS checks relevant to the change.
- [ ] Commit and push the source changes to `main`.
- [ ] Confirm the **CI** workflow passes on GitHub.

## 2. Build release candidates on GitHub

1. Open the repository on GitHub.
2. Select **Actions** → **Release**.
3. Select **Run workflow**, choose `main`, and confirm the run.
4. Wait for the validation and macOS, Windows, and Linux build jobs to finish.
5. Open the completed workflow run and download these artifacts:
   - `release-macos`
   - `release-windows`
   - `release-linux`
6. Extract each downloaded ZIP. Confirm it contains the expected installer, `SHA256SUMS-<platform>.txt`, and `SIGNING-STATUS-<platform>.txt`. The macOS artifact must contain separate `arm64` and `x64` DMGs rather than a universal DMG.

Manual workflow runs do not create a GitHub Release. Candidate artifacts are retained by GitHub Actions for 14 days.

## 3. Verify artifacts

### Automated gates

- [ ] `npm ci`, `npm run check`, and `npm run audit` passed.
- [ ] macOS, Windows, and Linux packaging jobs passed on their native GitHub runners.
- [ ] The macOS artifact contains one arm64 DMG and one x64 DMG, and its checksum file lists both.
- [ ] Packaged ASAR contents and Electron fuses passed verification.
- [ ] The Linux native menu smoke test passed; review `menu-bar-linux-test` screenshots and logs. This covers X11 with IceWM, not Cinnamon or Wayland.
- [ ] Every installer has a SHA-256 checksum and signing-status file.
- [ ] A locally calculated checksum matches the accompanying checksum file.

### WeRead smoke tests

Run these checks on every platform and architecture available to you. Test the arm64 DMG on Apple Silicon and the x64 DMG on Intel when possible. Ask a trusted user or contributor to cover unavailable hardware, Windows, or Linux; never put account credentials in CI.

- [ ] The installer/package opens successfully.
- [ ] QR login succeeds and the session persists after relaunch.
- [ ] Existing users upgrading from 1.0.4 remain signed in.
- [ ] First launch shows the welcome page once; **Continue** and **Navigation → Home** both open WeRead, and later launches go straight there.
- [ ] Shelf groups, book pages, and the reader open correctly. Test this while signed in: groups stop opening if the user agent includes `Electron/`.
- [ ] **Navigation → Reopen Last Page at Startup** is off by default. When on, quitting on a book reopens it at the next launch, including after an offline start followed by **Continue** or **Retry**; when off, launch opens the home page.
- [ ] Menus, dialogs, and the welcome page follow the system language (Chinese and English), and **View → Language** switches them immediately and is remembered after a restart.
- [ ] Text selection/copy, notes, fullscreen, and file upload still work.
- [ ] Back, Forward, Home, Reload, and Retry behave correctly.
- [ ] A second launch restores and focuses the existing window.
- [ ] Window bounds and maximized state restore on the active display.
- [ ] The Tencent privacy link opens in the system browser.
- [ ] HTTP, custom-scheme, credential-bearing, and deceptive-host URLs remain blocked.
- [ ] Offline startup shows the recovery page and Retry recovers after reconnecting.
- [ ] Automatic update checks default to monthly and the daily/weekly/monthly choices persist after relaunch.
- [ ] Disabling automatic checks persists after relaunch; **Check for Updates…** still works manually.
- [ ] Automatic check failures are silent; manual failures are explained.
- [ ] Linux/Windows: the menu bar is visible by default; **View → Auto-hide Menu Bar (Alt to Show)** hides it immediately; **Alt** reveals it temporarily and **Ctrl+Shift+M** restores it permanently.
- [ ] Both menu bar choices survive restarting; changing update-check settings does not reset a hidden menu bar; navigation, zoom, and fullscreen still work.
- [ ] macOS: **View** offers Actual Size, Zoom In, Zoom Out, and full screen, and their shortcuts work. Only one full-screen item appears.
- [ ] macOS retains the native system menu and does not offer the window-menu auto-hide option.
- [ ] For the menu bar change, the original reporter or another Cinnamon user has tested the candidate AppImage and confirmed the result. Record the workflow commit, desktop/session details, screenshots, and feedback using the [candidate test guide](MENU_BAR_TESTING_zh_CN.md) before publishing.

### Distribution trust

- [ ] Signed macOS builds pass `codesign --verify --deep --strict` and `spctl --assess`.
- [ ] The macOS notarization ticket is stapled and validates offline.
- [ ] Signed Windows builds show the expected publisher and pass signature verification.
- [ ] Unsigned macOS/Windows artifacts contain `-unsigned` in the filename.
- [ ] Release text does not imply that an unsigned artifact is signed or trusted.

## 4. Publish the release

Only proceed after the release-candidate workflow and available smoke tests pass.

```sh
git switch main
git pull --ff-only
git status --short
git tag -a v1.2.0 -m "WeRead Desktop v1.2.0"
git push origin v1.2.0
```

Replace `1.2.0` if the version in `package.json` changes. Do not reuse or move a published version tag; fix the problem and create a new patch version instead.

The tag-triggered **Release** workflow verifies that the tag equals `v${package.version}`, rebuilds all artifacts from the tagged commit, and publishes a GitHub Release with generated notes.

## 5. Final GitHub checks

- [ ] The published release contains both macOS DMGs (arm64 and x64), plus the EXE, AppImage, deb, checksums, and signing-status files.
- [ ] Artifact filenames use the expected version and architecture.
- [ ] Signing status is accurate and unsigned artifacts are clearly labeled.
- [ ] The latest-release link resolves to the new release.
- [ ] Install at least the macOS artifact downloaded from the published release rather than relying only on the local build.
- [ ] Monitor the repository issues after release and prepare a patch release if a platform-specific problem is reported.
