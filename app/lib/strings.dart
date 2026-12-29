/// Words on the screens. To add a language, copy the 'en' block.
class Strings {
  const Strings(this.lang);

  final String lang;

  static const languages = {'hi': 'हिंदी', 'en': 'English'};

  String _t(String key) => _all[lang]?[key] ?? _all['en']![key]!;

  String get appName => _t('appName');
  String get chooseState => _t('chooseState');
  String get next => _t('next');
  String get today => _t('today');
  String get optional => _t('optional');
  String get optionalHelp => _t('optionalHelp');
  String get moon => _t('moon');
  String get loadError => _t('loadError');

  String count(int n) => _t('count').replaceAll('{n}', '$n');
  String onlyFor(String who) => _t('onlyFor').replaceAll('{who}', who);
  String checked(String how) => _t('checked_$how');

  /// Extra words for a day that is not an ordinary public holiday.
  String? type(String type) => switch (type) {
        'weekend' => _t('weekend'),
        'state' => _t('state'),
        'bank' => _t('bank'),
        _ => null,
      };

  String month(int m) => _months[lang]?[m - 1] ?? _months['en']![m - 1];
  String weekday(int d) => _weekdays[lang]?[d - 1] ?? _weekdays['en']![d - 1];

  static const _all = {
    'en': {
      'appName': 'Khula Calendar',
      'chooseState': 'Choose your state',
      'next': 'Next holiday',
      'today': 'Today',
      'optional': 'Optional holidays',
      'optionalHelp': 'Offices do not close. Employees may choose a few of these.',
      'moon': 'Date may change with the moon',
      'loadError': 'The list could not be opened.',
      'count': '{n} days',
      'onlyFor': 'Only for: {who}',
      'weekend': 'Falls on a weekly off',
      'state': 'By separate state order',
      'bank': 'Banks only',
      'checked_official': "Read in the government's own order.",
      'checked_copy': 'Read in a copy of the order. Please check important dates.',
      'checked_news': 'Read in news reports or on websites. Please confirm important dates.',
    },
    'hi': {
      'appName': 'खुला कैलेंडर',
      'chooseState': 'अपना राज्य चुनें',
      'next': 'अगली छुट्टी',
      'today': 'आज',
      'optional': 'ऐच्छिक छुट्टियाँ',
      'optionalHelp': 'दफ़्तर बंद नहीं होते। कर्मचारी इनमें से कुछ चुन सकते हैं।',
      'moon': 'चाँद के हिसाब से तारीख बदल सकती है',
      'loadError': 'सूची नहीं खुल पाई।',
      'count': '{n} दिन',
      'onlyFor': 'सिर्फ़ इनके लिए: {who}',
      'weekend': 'साप्ताहिक छुट्टी के दिन',
      'state': 'राज्य के अलग आदेश से',
      'bank': 'सिर्फ़ बैंक',
      'checked_official': 'सरकार के अपने आदेश में पढ़ी गई।',
      'checked_copy': 'आदेश की प्रति में पढ़ी गई। ज़रूरी तारीख मिला लें।',
      'checked_news': 'ख़बरों या वेबसाइटों से पढ़ी गई। ज़रूरी तारीख पक्की कर लें।',
    },
  };

  static const _months = {
    'en': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    'hi': ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  };

  static const _weekdays = {
    'en': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    'hi': ['सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार', 'रविवार'],
  };
}
