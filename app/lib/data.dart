import 'dart:convert';

/// One day in a state's list.
class Holiday {
  Holiday({required this.date, required this.id, required this.type, this.moon = false, this.onlyFor});

  factory Holiday.fromJson(Map<String, dynamic> j) => Holiday(
        date: DateTime.parse('${j['date']}T00:00:00Z'),
        id: j['name'] as String,
        type: j['type'] as String,
        moon: j['moon'] == true,
        onlyFor: j['only_for'] as String?,
      );

  final DateTime date;
  final String id;
  final String type;
  final bool moon;
  final String? onlyFor;

  /// Most offices close, or it falls on a day they are closed anyway.
  bool get isOff => type == 'public' || type == 'weekend' || type == 'state';
}

/// The holidays of one state in one year.
class HolidayList {
  HolidayList({required this.code, required this.year, required this.state, required this.checked, required this.holidays});

  factory HolidayList.fromJson(Map<String, dynamic> j) => HolidayList(
        code: j['code'] as String,
        year: j['year'] as int,
        state: (j['state'] as Map).cast<String, String>(),
        checked: (j['order'] as Map)['checked'] as String,
        holidays: [for (final h in j['holidays'] as List) Holiday.fromJson(h as Map<String, dynamic>)],
      );

  final String code;
  final int year;
  final Map<String, String> state;
  final String checked;
  final List<Holiday> holidays;

  /// The first day off on or after [today], or null when the year has none left.
  Holiday? next(DateTime today) {
    final day = DateTime.utc(today.year, today.month, today.day);
    for (final h in holidays) {
      if (h.isOff && !h.date.isBefore(day)) return h;
    }
    return null;
  }
}

/// Everything in assets/data.json.
class CalendarData {
  CalendarData({required this.names, required this.lists, this.words = const {}});

  factory CalendarData.parse(String source) {
    final j = jsonDecode(source) as Map<String, dynamic>;
    return CalendarData(
      names: {
        for (final e in (j['names'] as Map<String, dynamic>).entries) e.key: (e.value as Map).cast<String, String>(),
      },
      words: {
        for (final e in (j['words'] as Map<String, dynamic>).entries) e.key: (e.value as Map).cast<String, String>(),
      },
      lists: [for (final l in j['lists'] as List) HolidayList.fromJson(l as Map<String, dynamic>)],
    );
  }

  final Map<String, Map<String, String>> names;
  final List<HolidayList> lists;

  /// Words such as "Sikh employees", by their English text and then by language.
  final Map<String, Map<String, String>> words;

  /// [text] in [lang], or as it stands in the list while nobody has translated it.
  String wordOf(String text, String lang) => words[text]?[lang] ?? text;

  /// The name in [lang], or in English while nobody has translated it yet.
  String nameOf(String id, String lang) => names[lang]?[id] ?? names['en']![id]!;
}
