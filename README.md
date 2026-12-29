# Khula Calendar · खुला कैलेंडर

Government holidays for every Indian state, each with the order it comes from. A website, phone calendar files, JSON data and a Flutter app. Free, with no ads, no login and no tracking.

**Website:** <https://umeshpunia.github.io/open-calendar/>

**हिंदी में:** हर राज्य की सरकारी छुट्टियों की खुली सूची, सरकारी आदेश के साथ। अपने राज्य की सूची या अपनी भाषा के नाम जोड़ने के लिए कोडिंग ज़रूरी नहीं। [शुरू यहाँ से करें](CONTRIBUTING.md#हिंदी-में)।

## Why

Holi 2027 is a holiday on 22 March in Maharashtra and on 23 March in Haryana. Janmashtami is on 24 August in Uttar Pradesh and on 25 August in Delhi. Each state publishes its own order, often as a scanned PDF, and calendar apps guess. Here every list names its order, and says honestly whether somebody has read it.

## What is here now

| List for 2027 | Read in |
| --- | --- |
| Central government (Delhi offices) | The government's own order |
| Maharashtra, West Bengal | A copy of the order |
| Haryana, Tamil Nadu, Uttar Pradesh | News or websites, still to be checked against the order |

31 states and union territories are still missing. [Add yours](CONTRIBUTING.md#add-a-state).

## Help in 10 minutes

- **Add your state's 2027 list.** One text file, edited on the GitHub website.
- **Add your language.** Write festival names the way your family says them.
- **Check a list against the real order** and fix what is wrong.
- **Write code.** The website is plain Node.js and the app is Flutter.

Pick an [open issue](../../issues) or read [CONTRIBUTING.md](CONTRIBUTING.md).

## Use the data

After `npm run build` the files are in `dist/`:

- `api/v1/index.json` lists every state and year.
- `api/v1/2027/IN-HR.json` is one state's list, with names in every language.
- `ics/in-hr-2027-hi.ics` opens in any phone or computer calendar.

Each holiday has a `type`:

| type | Meaning |
| --- | --- |
| `public` | In the order's main list |
| `weekend` | The order names it apart, because it falls on a weekly off |
| `state` | Given by a separate state order, not under the Negotiable Instruments Act |
| `bank` | Banks only |
| `optional` | Offices stay open, employees may choose a few |

`moon: true` means that the date can change when the moon is sighted.

`only_for` says who gets the day when it is not everybody, and `only_for_names` holds the same text in every language.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```
npm install
npm run check
npm test
npm start
```

For the app you need [Flutter](https://flutter.dev):

```
cd app
flutter test
flutter run
```

## Please note

This is not a government site. Dates can change, sometimes at short notice, so check the order before an exam, a court date or travel.

## Licence

[MIT](LICENSE), for the code and for the lists. The Khand font in `site/fonts` is by the Indian Type Foundry, under the [SIL Open Font License](site/fonts/OFL.txt).
