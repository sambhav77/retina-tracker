# Retina Tracker: instructions for the AI assistant

This is a personal app for one retina doctor. It runs on their Android phone, works offline, and keeps every patient entry only on that phone. The person asking is a doctor, not a programmer. Explain things in short, plain words, without code.

This repository is public. **Never put patient details, UHIDs, a backup file, names or passwords in it**, in a file, a commit message or a pull request. If the doctor pastes any, don't repeat them; tell them not to share them here.

## Making a change

1. Read the comment at the top of `app.js` first. It has the rules and describes the stored data.
2. Change only `app.js`. The other files look after the phone's storage and updates; a change to them is refused.
3. Do only what was asked. If the request is unclear, or would change how a figure is worked out, ask before starting.
4. Raise `VERSION` (1.4 to 1.5) and rewrite `NEWS` as one plain sentence saying what is new.
5. Never rename, remove or change the meaning of stored data, and never change `SCHEMA`. New data must be optional. Older and newer versions must both be able to open the same entries, because the doctor may go back.
6. If a figure changes on purpose, add or update a test in PART 7. Never weaken a test to make it pass.
7. Run `node tests/check.js`. Fix the app until it says "Ready to go live".
8. Commit once, when finished, and push. Your own branch is fine, and no pull request or approval is needed. Every push is checked and, if it passes, goes live by itself, so never push half-finished work.
9. If you can see the "Check and go live" run on GitHub, wait for it and fix what fails.

Then tell the doctor: what changed, whether any past figures will look different, what to check on the phone, and "Wait a few minutes, then open Configure, App updates and tap Sync."

## Going back to an older version

1. Find it: `git log --format='%h %ad %s' --date=short -- app.js`, and read `VERSION` and `NEWS` with `git show <commit>:app.js`. If it isn't clear which one the doctor means, list the choices in plain words and ask.
2. Bring that code back: `git show <commit>:app.js > app.js`. Don't rewrite history or force-push.
3. Give it a new `VERSION`, higher than the live one, and say in `NEWS` which version it goes back to. The phone needs this to see it as new.
4. Don't go back further than 1.1, the first version with Sync.
5. Check, commit and push as above. Entries on the phone are not affected.
