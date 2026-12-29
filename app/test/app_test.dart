import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:khula_calendar/data.dart';
import 'package:khula_calendar/main.dart';
import 'package:khula_calendar/strings.dart';

void main() {
  final source = File('assets/data.json').readAsStringSync();

  test('every holiday has a name in English', () {
    final data = CalendarData.parse(source);
    expect(data.lists, isNotEmpty);
    for (final l in data.lists) {
      for (final h in l.holidays) {
        expect(data.nameOf(h.id, 'en'), isNotEmpty);
        expect(h.date.year, l.year);
      }
    }
  });

  test('a name nobody has translated is shown in English', () {
    final data = CalendarData(names: {'en': {'holi': 'Holi'}, 'ta': {}}, lists: []);
    expect(data.nameOf('holi', 'ta'), 'Holi');
  });

  test('who gets a day is written in the reader\'s language', () {
    final data = CalendarData.parse(source);
    for (final l in data.lists) {
      for (final h in l.holidays.where((h) => h.onlyFor != null)) {
        expect(data.wordOf(h.onlyFor!, 'hi'), isNot(matches(RegExp('[A-Za-z]'))));
        expect(data.wordOf(h.onlyFor!, 'en'), h.onlyFor);
      }
    }
  });

  test('next holiday: today counts, optional and bank days do not', () {
    final hr = CalendarData.parse(source).lists.firstWhere((l) => l.code == 'IN-HR' && l.year == 2027);
    expect(hr.next(DateTime(2027, 1, 26, 23, 59))!.id, 'republic-day');
    expect(hr.next(DateTime(2027, 3, 24))!.id, isNot('good-friday'));
    expect(hr.next(DateTime(2027, 12, 26)), isNull);
  });

  test('both languages have every word', () {
    for (final lang in Strings.languages.keys) {
      final s = Strings(lang);
      for (var m = 1; m <= 12; m++) {
        expect(s.month(m), isNotEmpty);
      }
      for (final how in ['official', 'copy', 'news']) {
        expect(s.checked(how), isNotEmpty);
      }
    }
  });

  for (final size in [const Size(320, 568), const Size(844, 390)]) {
    for (final scale in [1.0, 2.0]) {
      testWidgets('pick a state and read its list, ${size.width.toInt()} wide, text x$scale', (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        tester.platformDispatcher.textScaleFactorTestValue = scale;
        addTearDown(tester.view.reset);
        addTearDown(tester.platformDispatcher.clearAllTestValues);

        await tester.pumpWidget(KhulaCalendarApp(load: () async => source, now: () => DateTime(2027, 1, 20)));
        await tester.pumpAndSettle();
        expect(find.text('अपना राज्य चुनें'), findsOneWidget);
        await tester.tap(find.text('English'));
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(find.text('Haryana'), 100);
        await tester.ensureVisible(find.text('Haryana'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Haryana'));
        await tester.pumpAndSettle();
        expect(find.textContaining('Next holiday: Republic Day, 26 January'), findsOneWidget);
        await tester.scrollUntilVisible(find.text('Optional holidays'), 400, maxScrolls: 200);
        expect(tester.takeException(), isNull);
      });
    }
  }
}
