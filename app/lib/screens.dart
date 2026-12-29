import 'package:material_ui/material_ui.dart';

import 'data.dart';
import 'strings.dart';

/// First screen: pick a state.
class StatesScreen extends StatelessWidget {
  const StatesScreen({super.key, required this.data, required this.strings, required this.now, required this.onLanguage});

  final CalendarData data;
  final Strings strings;
  final DateTime Function() now;
  final ValueChanged<String> onLanguage;

  @override
  Widget build(BuildContext context) {
    final s = strings;
    return Scaffold(
      appBar: AppBar(
        title: Text(s.appName),
        actions: [
          for (final e in Strings.languages.entries)
            if (e.key != s.lang) TextButton(onPressed: () => onLanguage(e.key), child: Text(e.value)),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 4, 4, 12),
            child: Text(s.chooseState, style: Theme.of(context).textTheme.headlineSmall),
          ),
          for (final list in data.lists)
            Card(
              child: ListTile(
                title: Text(list.state[s.lang] ?? list.state['en']!),
                subtitle: Text('${list.year}, ${s.count({for (final h in list.holidays) if (h.isOff) h.date}.length)}'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => HolidaysScreen(data: data, list: list, strings: s, now: now)),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Second screen: the days of one state, month by month.
class HolidaysScreen extends StatelessWidget {
  const HolidaysScreen({super.key, required this.data, required this.list, required this.strings, required this.now});

  final CalendarData data;
  final HolidayList list;
  final Strings strings;
  final DateTime Function() now;

  @override
  Widget build(BuildContext context) {
    final s = strings;
    final text = Theme.of(context).textTheme;
    final colors = Theme.of(context).colorScheme;
    final next = list.next(now());

    List<Widget> months(Iterable<Holiday> days) {
      final out = <Widget>[];
      var month = 0;
      for (final h in days) {
        if (h.date.month != month) {
          month = h.date.month;
          out.add(Padding(
            padding: const EdgeInsets.fromLTRB(16, 20, 16, 4),
            child: Text(s.month(month), style: text.titleMedium),
          ));
        }
        out.add(HolidayTile(
          holiday: h,
          name: data.nameOf(h.id, s.lang),
          onlyFor: h.onlyFor == null ? null : data.wordOf(h.onlyFor!, s.lang),
          strings: s,
        ));
      }
      return out;
    }

    String nextLine(Holiday h) {
      final t = now();
      final isToday = h.date == DateTime.utc(t.year, t.month, t.day);
      return '${isToday ? s.today : s.next}: ${data.nameOf(h.id, s.lang)}, ${h.date.day} ${s.month(h.date.month)}';
    }

    final optional = list.holidays.where((h) => h.type == 'optional');
    return Scaffold(
      appBar: AppBar(title: Text('${list.state[s.lang] ?? list.state['en']!} ${list.year}')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          if (next != null)
            Container(
              margin: const EdgeInsets.all(16),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: colors.primaryContainer, borderRadius: BorderRadius.circular(8)),
              child: Text(nextLine(next), style: text.titleMedium?.copyWith(color: colors.onPrimaryContainer)),
            ),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Text(s.checked(list.checked), style: text.bodySmall)),
          ...months(list.holidays.where((h) => h.type != 'optional')),
          if (optional.isNotEmpty) ...[
            Padding(padding: const EdgeInsets.fromLTRB(16, 32, 16, 0), child: Text(s.optional, style: text.titleLarge)),
            Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Text(s.optionalHelp, style: text.bodySmall)),
            ...months(optional),
          ],
        ],
      ),
    );
  }
}

/// One day: the date in red like on a wall calendar, and its name.
class HolidayTile extends StatelessWidget {
  const HolidayTile({super.key, required this.holiday, required this.name, required this.strings, this.onlyFor});

  final Holiday holiday;
  final String name;
  final String? onlyFor;
  final Strings strings;

  @override
  Widget build(BuildContext context) {
    final h = holiday;
    final colors = Theme.of(context).colorScheme;
    final about = [
      strings.weekday(h.date.weekday),
      if (h.type != 'bank' || onlyFor == null) ?strings.type(h.type),
      if (onlyFor != null) strings.onlyFor(onlyFor!),
      if (h.moon) strings.moon,
    ].join(' · ');
    return ListTile(
      leading: SizedBox(
        width: 44,
        child: Text(
          '${h.date.day}',
          textAlign: TextAlign.center,
          textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.3),
          style: TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: h.isOff ? colors.primary : colors.onSurface),
        ),
      ),
      title: Text(name),
      subtitle: Text(about),
    );
  }
}
