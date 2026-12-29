# How to help

You need a GitHub account. For lists and languages you don't need to install anything: open the file on GitHub, press the pencil, make your change, and choose "Propose changes".

One rule matters more than all others: **every date needs a link to where you read it.** We don't accept dates from memory, from an AI answer or from a calendar app.

## Take a task

1. Pick an [open issue](../../issues). `good first issue` marks the easy ones.
2. Write a comment that you want it, and wait until it is assigned to you. Work that nobody asked for may not be merged.
3. One task per person at a time. When your pull request is merged, take the next one.
4. If there is no pull request after 7 days, the task is free again. You can ask for more time.

One person reviews everything here, usually in a few days. If a week passes without an answer, a friendly reminder is fine.

## How a change gets in

`main` holds only finished work. Everything else happens on a branch.

1. Make your change on a branch in your own fork. The pencil on the GitHub website does both for you.
2. Open a pull request to `main`. The checks run by themselves and tell you what to fix.
3. The project's owner reads it and merges it. Nobody pushes to `main` directly, regular contributors included.

## Add a state

1. Find the state's holiday order for the year. It is usually on the site of the General Administration Department. The title says something like "Public holidays for the year 2027".
2. Create `data/2027/IN-XX.yaml`. The code for your state is in [`data/states.yaml`](data/states.yaml). Copy [`data/2027/IN-MH.yaml`](data/2027/IN-MH.yaml) to start.
3. Fill in the order, then one block for each holiday:

```yaml
state: IN-MH
year: 2027
order:
  number: "Sarvasu-1126/C.R.146/Japuk (29)"
  date: 2026-12-21
  issued_by: General Administration Department, Government of Maharashtra
  official_url: https://...   # the order on a government site, if there is one
  read_from: https://...      # the page or PDF that you really read
  checked: official           # official, copy or news
holidays:
  - date: 2027-01-26
    day: Tue
    name: republic-day
    type: public
```

- **checked:** `official` when you read the order on a government site, `copy` when you read a copy of the order elsewhere, `news` when you read about it.
- **day:** copy the weekday from the order. If the date and the weekday don't match, the check tells you, and that catches most typing mistakes.
- **name:** a key from [`data/names/en.yaml`](data/names/en.yaml). If your festival is not there, add it to that file, and to your own language's file if you can.
- **type:** `public`, `weekend`, `state`, `bank` or `optional`. The [README](README.md#use-the-data) says what each one means.
- **moon: true** for days that depend on the moon, such as Eid and Muharram.
- **only_for:** when only some offices, districts or people get the day. Write it in English.

The website is in Hindi too, so a new festival name, `only_for` or `issued_by` needs its Hindi text: names go in `data/names/hi.yaml`, the rest in [`data/words.yaml`](data/words.yaml). The check tells you what is missing. If you don't write Hindi, say so in your pull request and somebody will add it.

Two festivals on one date are two blocks.

## Add a language

Create `data/names/xx.yaml`, where `xx` is your language's code, such as `mr` for Marathi, `ta` for Tamil or `bn` for Bengali. Copy [`data/names/hi.yaml`](data/names/hi.yaml) and change only the right side. You can start with ten names. Whatever is missing is shown in English until someone adds it. [`data/words.yaml`](data/words.yaml) holds the few other words, such as "Sikh employees".

To put the whole website in your language, add `site/text/xx.yaml` too. From then on every name and word needs its text in your language.

## Fix a wrong date

Change it in the state's file and put the link to the order in your pull request. If you can't make the change yourself, open an issue with the link.

## Code

Press **Fork** on GitHub, then get your copy. You need [Node.js](https://nodejs.org) 20 or newer. There are no keys or secrets to set up.

```
git clone https://github.com/YOUR-NAME/open-calendar
cd open-calendar
git switch -c my-change
```

Then build and test:

```
npm install
npm run build    # website, data and the app's data file
npm test
cd app && flutter analyze && flutter test
```

- When a list or a name changes, `npm run build` also updates `app/assets/data.json`. Commit it if you can. If you edited on the GitHub website, a maintainer does that for you.
- Keep pull requests small, one thing in each.
- Please talk about a new library in an issue first. The website uses one, and the app uses only Flutter's own.
- The app must stay free of ads, trackers and anything that needs a login.

## AI tools

You may use them for code. Read and test the result yourself before you send it. For dates and names they are not a source.

## हिंदी में

पहले किसी [issue](../../issues) पर लिखें कि आप वह काम करना चाहते हैं, और उसके मिलने का इंतज़ार करें। एक समय में एक ही काम लें।

1. अपने राज्य का 2027 का छुट्टी वाला सरकारी आदेश ढूँढें।
2. [`data/2027/IN-MH.yaml`](data/2027/IN-MH.yaml) की नकल करके अपने राज्य की फ़ाइल बनाएँ। राज्य का कोड [`data/states.yaml`](data/states.yaml) में है।
3. हर तारीख आदेश से देखकर लिखें, और `read_from` में उसी पेज का लिंक दें।
4. GitHub पर "Propose changes" दबाएँ। कुछ गलत होगा तो जाँच खुद बता देगी कि कहाँ।
5. `main` में सिर्फ़ पूरा हो चुका काम रहता है। हर बदलाव अलग ब्रांच से pull request बनकर आता है, और प्रोजेक्ट के मालिक उसे जोड़ते हैं।

अपनी भाषा के नाम जोड़ने के लिए [`data/names/hi.yaml`](data/names/hi.yaml) की नकल करें और सिर्फ़ दाईं ओर के नाम बदलें। सवाल हिंदी में भी पूछ सकते हैं।

## Be kind

People of every state, faith and language are welcome here. The [code of conduct](CODE_OF_CONDUCT.md) says what that means.
