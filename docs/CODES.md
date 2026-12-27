# Code words: a save moves to another phone

On the old phone: Saves, NEW PHONE?, Upload my save, a word (JIMMY). On the new phone: Saves, NEW PHONE?, I have a code, the same word. The save lands in save 1; a game that is there moves to an empty save first. No files, no accounts.

The game's site can only be read, so the saves wait in a mailbox: a free Firestore database in the owner's Google account. `src/moving.ts` talks to it, and `mailbox.project` there names the project. While that is empty, the game shows nothing of all this.

## Setting it up (once)

1. Go to https://console.firebase.google.com, sign in, and create a project on the free Spark plan (no Analytics, no payment details).
2. In the project: Databases & Storage, Firestore, Add database (or Create database). Standard edition, database ID `(default)`, any location, production mode.
3. On its Rules tab, replace everything with the rules below and tap Publish.
4. Put the project ID (Project settings, General) into `mailbox.project`, and try it: read a word that is not there (404), upload one, read it, and upload it with another key (403).

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /saves/{code} {
      function fine() {
        let d = request.resource.data;
        return code.matches('[A-Z]{3,12}') && d.keys().hasOnly(['save', 'key'])
          && d.save is string && d.save.size() < 900000 && d.key is string && d.key.size() < 65;
      }
      allow get: if true;
      allow create: if fine();
      allow update: if fine() && request.resource.data.key == resource.data.key;
    }
  }
}
```

So anybody who knows a word can load the save under it, nobody can list the words, and only the phone that used a word first (or the one the save moved to) can put a newer save there. That guards against mix-ups, not against somebody who writes a program for it, so nothing private belongs in a save. It holds fish and coins, no name and nothing about the phone. The free plan asks for no payment details and allows 20,000 uploads and 50,000 downloads a day. To free a word, delete its page under `saves` in the console.
