# The app

A small Flutter app that shows `assets/data.json`. It works without internet.

```
flutter pub get
flutter test
flutter run
```

- `lib/data.dart` reads the data.
- `lib/strings.dart` holds the words on the screens, in Hindi and English.
- `lib/screens.dart` has the two screens.

Don't edit `assets/data.json` by hand. Change the files in `data/` at the top of the repository and run `npm run build` there.
