'use strict';
/* Переводы. Ключ — русский текст; {x} — подстановка. Русский возвращается как есть. */
const LANGS = { ru: { name: 'RU', loc: 'ru-RU' }, en: { name: 'EN', loc: 'en-GB' }, de: { name: 'DE', loc: 'de-DE' } };
const DICT = [
  // критерии и уровни
  ['Старание', 'Effort', 'Fleiß'],
  ['Натянутые носки', 'Pointed toes', 'Gestreckte Füße'],
  ['Техника', 'Technique', 'Technik'],
  ['Концентрация', 'Focus', 'Konzentration'],
  ['Новичок 🌱', 'Beginner 🌱', 'Anfängerin 🌱'],
  ['Грация ✨', 'Grace ✨', 'Anmut ✨'],
  ['Звёздочка ⭐', 'Little star ⭐', 'Sternchen ⭐'],
  ['Мастер 🏅', 'Master 🏅', 'Meisterin 🏅'],
  ['Чемпионка 👑', 'Champion 👑', 'Championesse 👑'],
  // общее
  ['Загрузка…', 'Loading…', 'Lädt…'],
  ['Нет связи с сервером', 'No connection to the server', 'Keine Verbindung zum Server'],
  ['Ошибка {n}', 'Error {n}', 'Fehler {n}'],
  ['Не удалось открыть фото', 'Could not open the photo', 'Foto konnte nicht geöffnet werden'],
  ['☁️ сохранено', '☁️ saved', '☁️ gespeichert'],
  ['⏳ сохраняю…', '⏳ saving…', '⏳ speichert…'],
  ['⚠️ не сохранено — нажми, чтобы повторить', '⚠️ not saved — tap to retry', '⚠️ nicht gespeichert — zum Wiederholen tippen'],
  ['Данные изменились на другом устройстве — обновил. Повтори действие.', 'Data changed on another device — refreshed. Please repeat the action.', 'Daten wurden auf einem anderen Gerät geändert — aktualisiert. Bitte wiederholen.'],
  ['Кабинет родителя', 'Parent area', 'Elternbereich'],
  ['Группа: {g}', 'Group: {g}', 'Gruppe: {g}'],
  ['Все дети', 'All children', 'Alle Kinder'],
  ['все дети', 'all children', 'alle Kinder'],
  ['Без группы', 'No group', 'Ohne Gruppe'],
  ['без группы', 'no group', 'ohne Gruppe'],
  ['👧 Дети', '👧 Children', '👧 Kinder'],
  ['🏆 Рейтинг месяца', '🏆 Monthly ranking', '🏆 Monatsranking'],
  ['+ Добавить', '+ Add', '+ Hinzufügen'],
  ['В этой группе пока никого. Нажми «+ Добавить» 👆', 'Nobody in this group yet. Tap “+ Add” 👆', 'In dieser Gruppe ist noch niemand. Tippe auf „+ Hinzufügen“ 👆'],
  ['удалить', 'delete', 'löschen'],
  ['точно удалить?', 'really delete?', 'wirklich löschen?'],
  ['всего ⭐', 'total ⭐', 'gesamt ⭐'],
  ['тренировок', 'sessions', 'Trainings'],
  ['средняя', 'average', 'Schnitt'],
  ['До «{l}» ещё {n} ⭐', '{n} ⭐ to “{l}”', 'Noch {n} ⭐ bis „{l}“'],
  ['Максимальный уровень! 👑', 'Top level! 👑', 'Höchstes Level! 👑'],
  ['Оценить тренировку', 'Rate the training', 'Training bewerten'],
  ['✅ Был(а) на тренировке', '✅ Attended the training', '✅ Beim Training anwesend'],
  ['📷 Добавить фото', '📷 Add photo', '📷 Foto hinzufügen'],
  ['⏳ загружаю…', '⏳ uploading…', '⏳ lädt hoch…'],
  ['Комментарий (необязательно)', 'Comment (optional)', 'Kommentar (optional)'],
  ['Сохранить оценки', 'Save ratings', 'Bewertungen speichern'],
  ['История', 'History', 'Verlauf'],
  ['не был(а)', 'absent', 'fehlte'],
  ['Фото тренировки', 'Training photo', 'Trainingsfoto'],
  ['убрать', 'remove', 'entfernen'],
  ['Пока нет оценок', 'No ratings yet', 'Noch keine Bewertungen'],
  ['Сменить фото ребёнка', 'Change child photo', 'Kinderfoto ändern'],
  ['Убрать фото', 'Remove photo', 'Foto entfernen'],
  ['Поставь звёзды за все пункты', 'Give stars for every item', 'Vergib Sterne für alle Punkte'],
  ['Фото ещё загружается…', 'Photo is still uploading…', 'Foto wird noch hochgeladen…'],
  ['Выбери дату', 'Pick a date', 'Datum wählen'],
  ['Сохранено! +{n} ⭐', 'Saved! +{n} ⭐', 'Gespeichert! +{n} ⭐'],
  ['Отмечено: не был(а)', 'Marked as absent', 'Als abwesend markiert'],
  ['Фото профиля убрано', 'Profile photo removed', 'Profilfoto entfernt'],
  ['Телефон: только цифры, +, пробелы, скобки и дефис', 'Phone: digits, +, spaces, brackets and hyphen only', 'Telefon: nur Ziffern, +, Leerzeichen, Klammern und Bindestrich'],
  ['Загружаю фото…', 'Uploading photo…', 'Foto wird hochgeladen…'],
  ['Фото профиля обновлено', 'Profile photo updated', 'Profilfoto aktualisiert'],
  ['Не больше 6 фото за тренировку', 'No more than 6 photos per training', 'Höchstens 6 Fotos pro Training'],
  ['Группа изменена', 'Group changed', 'Gruppe geändert'],
  ['👑 Ребёнок месяца выбран!', '👑 Child of the month chosen!', '👑 Kind des Monats gewählt!'],
  // карточка о ребёнке
  ['Дата рождения', 'Date of birth', 'Geburtsdatum'],
  ['Родитель', 'Parent', 'Elternteil'],
  ['Телефон', 'Phone', 'Telefon'],
  ['О ребёнке', 'About the child', 'Über das Kind'],
  ['ℹ️ О ребёнке', 'ℹ️ About the child', 'ℹ️ Über das Kind'],
  ['Имя', 'Name', 'Name'],
  ['Имя родителя', 'Parent name', 'Name des Elternteils'],
  ['Телефон родителя', 'Parent phone', 'Telefon der Eltern'],
  ['позвонить', 'call', 'anrufen'],
  ['убрать фото профиля', 'remove profile photo', 'Profilfoto entfernen'],
  // доступ
  ['🔑 Доступ родителя', '🔑 Parent access', '🔑 Zugang der Eltern'],
  ['Логин: ', 'Login: ', 'Login: '],
  ['Новый пароль: ', 'New password: ', 'Neues Passwort: '],
  ['Новый пароль (от {n} символов)', 'New password ({n}+ characters)', 'Neues Passwort (ab {n} Zeichen)'],
  ['🎲 придумать пароль', '🎲 generate password', '🎲 Passwort erzeugen'],
  ['Сменить пароль', 'Change password', 'Passwort ändern'],
  ['Удалить доступ', 'Delete access', 'Zugang löschen'],
  ['Родитель увидит только оценки своего ребёнка. Передай ему логин и пароль сам.', 'The parent will only see their own child’s ratings. Give them the login and password yourself.', 'Die Eltern sehen nur die Bewertungen ihres Kindes. Gib ihnen Login und Passwort selbst weiter.'],
  ['Логин', 'Login', 'Login'],
  ['Пароль (от {n} символов)', 'Password ({n}+ characters)', 'Passwort (ab {n} Zeichen)'],
  ['Создать доступ', 'Create access', 'Zugang erstellen'],
  ['Нужны логин и пароль (от {n} символов)', 'Login and password required ({n}+ characters)', 'Login und Passwort nötig (ab {n} Zeichen)'],
  ['Данные ещё не сохранены, попробуй позже', 'Data not saved yet, try again later', 'Daten noch nicht gespeichert, versuche es später'],
  ['Доступ создан. Логин: {l} · пароль: {p}', 'Access created. Login: {l} · password: {p}', 'Zugang erstellt. Login: {l} · Passwort: {p}'],
  ['Доступ удалён', 'Access deleted', 'Zugang gelöscht'],
  ['Пароль — минимум {n} символов', 'Password: at least {n} characters', 'Passwort: mindestens {n} Zeichen'],
  ['Пароль изменён: {p}', 'Password changed: {p}', 'Passwort geändert: {p}'],
  ['Пароль изменён', 'Password changed', 'Passwort geändert'],
  // вход
  ['Создайте аккаунт тренера', 'Create the coach account', 'Trainerkonto erstellen'],
  ['Вход', 'Sign in', 'Anmelden'],
  ['Пароль', 'Password', 'Passwort'],
  ['Повторите пароль', 'Repeat password', 'Passwort wiederholen'],
  ['Код установки (из настроек сервера)', 'Setup code (from server settings)', 'Einrichtungscode (aus den Servereinstellungen)'],
  ['Создать и войти', 'Create and sign in', 'Erstellen und anmelden'],
  ['Войти', 'Sign in', 'Anmelden'],
  ['Тренер создаёт доступ родителям в карточке ребёнка.', 'The coach creates parent access in the child’s card.', 'Der Trainer erstellt den Elternzugang in der Kinderkarte.'],
  ['Тренер и родители входят здесь по своему логину и паролю.', 'Coach and parents sign in here with their own login and password.', 'Trainer und Eltern melden sich hier mit eigenem Login und Passwort an.'],
  ['Введите логин и пароль', 'Enter login and password', 'Login und Passwort eingeben'],
  ['Пароли не совпадают', 'Passwords do not match', 'Passwörter stimmen nicht überein'],
  // рейтинг
  ['Назад', 'Back', 'Zurück'],
  ['Вперёд', 'Forward', 'Weiter'],
  ['идёт', 'ongoing', 'läuft'],
  ['завершён', 'finished', 'beendet'],
  ['скоро', 'upcoming', 'bald'],
  ['⭐ Больше всех звёзд', '⭐ Most stars', '⭐ Meiste Sterne'],
  ['📅 Чаще всех ходит', '📅 Most regular', '📅 Am häufigsten dabei'],
  ['{n} из {t} трен.', '{n} of {t} sess.', '{n} von {t} Tr.'],
  ['📈 Самый большой прогресс', '📈 Biggest progress', '📈 Größter Fortschritt'],
  ['+{n} за трен.', '+{n} per session', '+{n} pro Training'],
  ['🥇 Больше всех наград', '🥇 Most awards', '🥇 Meiste Auszeichnungen'],
  ['👑 Ребёнок месяца · {g}', '👑 Child of the month · {g}', '👑 Kind des Monats · {g}'],
  ['пока не выбран', 'not chosen yet', 'noch nicht gewählt'],
  ['Поздравляем! 🎉', 'Congratulations! 🎉', 'Glückwunsch! 🎉'],
  ['По звёздам подходит: {n}', 'By stars it fits: {n}', 'Nach Sternen passt: {n}'],
  ['Нет оценок за этот месяц', 'No ratings this month', 'Keine Bewertungen in diesem Monat'],
  ['Трен.', 'Sess.', 'Tr.'],
  ['Ребёнок месяца', 'Child of the month', 'Kind des Monats'],
  ['В этой группе пока нет детей', 'No children in this group yet', 'In dieser Gruppe sind noch keine Kinder'],
  // меню групп
  ['👭 Группы', '👭 Groups', '👭 Gruppen'],
  ['Изменить', 'Edit', 'Bearbeiten'],
  ['+ Новая группа', '+ New group', '+ Neue Gruppe'],
  ['Изменить группу', 'Edit group', 'Gruppe bearbeiten'],
  ['Новая группа', 'New group', 'Neue Gruppe'],
  ['Группа сохранена', 'Group saved', 'Gruppe gespeichert'],
  ['Группа удалена', 'Group deleted', 'Gruppe gelöscht'],
  ['Точно удалить? Дети останутся без группы', 'Really delete? Children will stay without a group', 'Wirklich löschen? Die Kinder bleiben ohne Gruppe'],
  ['Удалить группу', 'Delete group', 'Gruppe löschen'],
  // облачко доступов
  ['🔑 Доступы', '🔑 Access', '🔑 Zugänge'],
  ['Тренер', 'Coach', 'Trainer'],
  ['нет доступа', 'no access', 'kein Zugang'],
  ['Копировать', 'Copy', 'Kopieren'],
  ['Новый пароль', 'New password', 'Neues Passwort'],
  ['Детей пока нет', 'No children yet', 'Noch keine Kinder'],
  ['🎲 создаёт новый пароль и показывает его один раз — старый перестаёт работать.', '🎲 creates a new password and shows it once — the old one stops working.', '🎲 erzeugt ein neues Passwort und zeigt es einmal an — das alte funktioniert dann nicht mehr.'],
  ['Сменить мой пароль', 'Change my password', 'Mein Passwort ändern'],
  ['{k}\nЛогин: {l}\nПароль: {p}', '{k}\nLogin: {l}\nPassword: {p}', '{k}\nLogin: {l}\nPasswort: {p}'],
  ['Скопировано', 'Copied', 'Kopiert'],
  ['Не удалось скопировать', 'Could not copy', 'Kopieren fehlgeschlagen'],
  // напоминания
  ['🔔 Напоминания', '🔔 Reminders', '🔔 Erinnerungen'],
  ['Сегодня', 'Today', 'Heute'],
  ['Завтра', 'Tomorrow', 'Morgen'],
  ['🎂 {w} день рождения — {n}', '🎂 {w} is the birthday of {n}', '🎂 {w} hat {n} Geburtstag'],
  ['Исполнится {y}', 'Turns {y}', 'Wird {y}'],
  [' · родитель: {p}', ' · parent: {p}', ' · Elternteil: {p}'],
  ['📞 Позвонить', '📞 Call', '📞 Anrufen'],
  ['💬 Написать', '💬 Message', '💬 Schreiben'],
  ['Открыть', 'Open', 'Öffnen'],
  ['Сейчас напоминаний нет 🎈', 'No reminders right now 🎈', 'Gerade keine Erinnerungen 🎈'],
  ['Ближайшие 30 дней', 'Next 30 days', 'Nächste 30 Tage'],
  ['{n} дн.', '{n} d.', '{n} Tg.'],
  ['Укажи дату рождения в карточке ребёнка, и я напомню за день.', 'Enter the birth date in the child’s card and I will remind you a day before.', 'Trage das Geburtsdatum in der Kinderkarte ein, dann erinnere ich einen Tag vorher.'],
  // мессенджер
  ['Вчера', 'Yesterday', 'Gestern'],
  ['Сообщения', 'Messages', 'Nachrichten'],
  ['Вы: ', 'You: ', 'Du: '],
  ['Сообщений пока нет', 'No messages yet', 'Noch keine Nachrichten'],
  ['Пока нет детей с доступом родителя.<br>Создай доступ в карточке ребёнка, и родитель сможет писать тебе.', 'No children with parent access yet.<br>Create access in the child’s card and the parent will be able to write to you.', 'Noch keine Kinder mit Elternzugang.<br>Erstelle den Zugang in der Kinderkarte, dann können die Eltern dir schreiben.'],
  ['Переписка', 'Conversation', 'Unterhaltung'],
  ['Сообщения тренеру', 'Messages to the coach', 'Nachrichten an den Trainer'],
  ['Напиши первое сообщение родителю.', 'Write the first message to the parent.', 'Schreibe die erste Nachricht an die Eltern.'],
  ['Здесь можно написать тренеру. Он ответит сюда же.', 'You can write to the coach here. They will reply here.', 'Hier kannst du dem Trainer schreiben. Er antwortet hier.'],
  ['Сообщение…', 'Message…', 'Nachricht…'],
  ['Отправить', 'Send', 'Senden'],
  // статический html
  ['Меню групп', 'Groups menu', 'Gruppenmenü'],
  ['Напоминания', 'Reminders', 'Erinnerungen'],
  ['Доступы', 'Access', 'Zugänge'],
  ['Выйти', 'Log out', 'Abmelden'],
  ['Закрыть', 'Close', 'Schließen'],
  ['🎀 RSG Star System', '🎀 RSG Star System', '🎀 RSG Star System'],
  ['за тренировку', 'for every training', 'fürs Training'],
  ['Художественная гимнастика', 'Rhythmic gymnastics', 'Rhythmische Sportgymnastik'],
  ['RSG Star System — художественная гимнастика', 'RSG Star System — rhythmic gymnastics', 'RSG Star System — Rhythmische Sportgymnastik'],
  ['Новая гимнастка', 'New gymnast', 'Neue Turnerin'],
  ['Имя ребёнка', 'Child’s name', 'Name des Kindes'],
  ['🔑 Доступ для родителя (можно создать позже)', '🔑 Parent access (can be created later)', '🔑 Elternzugang (kann später erstellt werden)'],
  ['Логин родителя', 'Parent login', 'Login der Eltern'],
  ['Добавить', 'Add', 'Hinzufügen'],
  ['Отмена', 'Cancel', 'Abbrechen'],
  ['Группа', 'Group', 'Gruppe'],
  ['Название (например, Младшая)', 'Name (e.g. Juniors)', 'Name (z. B. Jüngere)'],
  ['Сохранить', 'Save', 'Speichern'],
  ['Мой пароль', 'My password', 'Mein Passwort'],
  ['Старый пароль', 'Old password', 'Altes Passwort'],
  ['Новый пароль (от 6 символов)', 'New password (6+ characters)', 'Neues Passwort (ab 6 Zeichen)'],
  ['Сменить', 'Change', 'Ändern'],
  ['Выйти из аккаунта?', 'Log out of the account?', 'Vom Konto abmelden?'],
  ['Да, выйти', 'Yes, log out', 'Ja, abmelden'],
  ['Остаться', 'Stay', 'Bleiben'],
  ['Тренеры группы', 'Group coaches', 'Gruppentrainer'],
  ['Тренеры: {c}', 'Coaches: {c}', 'Trainer: {c}'],
  ['✅ Сегодня уже оценён(а) — можно изменить', '✅ Already rated today — you can edit', '✅ Heute schon bewertet — kann geändert werden'],
  ['✅ На {d} уже оценён(а) — можно изменить', '✅ Already rated for {d} — you can edit', '✅ Für {d} schon bewertet — kann geändert werden'],
  ['Обновить оценки', 'Update ratings', 'Bewertungen aktualisieren'],
  ['Обновлено! {n} ⭐', 'Updated! {n} ⭐', 'Aktualisiert! {n} ⭐'],
  ['Пароль: ', 'Password: ', 'Passwort: '],
  ['пароль не сохранён — задай в карточке ребёнка', 'password not stored — set it in the child’s card', 'Passwort nicht gespeichert — in der Kinderkarte setzen'],
  // ответы сервера
  ['Главный тренер', 'Head coach', 'Haupttrainer'],
  ['Тренеры', 'Coaches', 'Trainer'],
  ['👩‍🏫 Тренеры', '👩‍🏫 Coaches', '👩‍🏫 Trainer'],
  ['👪 Родители', '👪 Parents', '👪 Eltern'],
  ['Логин тренера', 'Coach login', 'Login des Trainers'],
  ['+ Добавить тренера', '+ Add coach', '+ Trainer hinzufügen'],
  ['Удалить', 'Delete', 'Löschen'],
  ['Тренер добавлен. Логин: {l} · пароль: {p}', 'Coach added. Login: {l} · password: {p}', 'Trainer hinzugefügt. Login: {l} · Passwort: {p}'],
  ['Тренер удалён', 'Coach deleted', 'Trainer gelöscht'],
  ['Только для главного тренера', 'Head coach only', 'Nur für den Haupttrainer'],
  ['Тренер не найден', 'Coach not found', 'Trainer nicht gefunden'],
  ['Главного тренера менять нельзя', 'The head coach cannot be changed', 'Der Haupttrainer kann nicht geändert werden'],
  ['Логин: 3–30 символов (буквы, цифры, . _ -)', 'Login: 3–30 characters (letters, digits, . _ -)', 'Login: 3–30 Zeichen (Buchstaben, Ziffern, . _ -)'],
  ['Пароль: от {n} символов', 'Password: at least {n} characters', 'Passwort: mindestens {n} Zeichen'],
  ['Пароль: от 6 символов', 'Password: at least 6 characters', 'Passwort: mindestens 6 Zeichen'],
  ['Телефон: слишком длинно', 'Phone: too long', 'Telefon: zu lang'],
  ['Имя родителя: слишком длинно', 'Parent name: too long', 'Name der Eltern: zu lang'],
  ['Неверная дата рождения', 'Invalid birth date', 'Ungültiges Geburtsdatum'],
  ['Неверные данные', 'Invalid data', 'Ungültige Daten'],
  ['Неверные группы', 'Invalid groups', 'Ungültige Gruppen'],
  ['Неверная группа', 'Invalid group', 'Ungültige Gruppe'],
  ['Неверный список детей', 'Invalid list of children', 'Ungültige Kinderliste'],
  ['Неверные данные ребёнка', 'Invalid child data', 'Ungültige Kinderdaten'],
  ['Слишком много тренировок', 'Too many sessions', 'Zu viele Trainings'],
  ['Неверная дата', 'Invalid date', 'Ungültiges Datum'],
  ['Оценка должна быть от 1 до 5', 'Rating must be from 1 to 5', 'Die Bewertung muss von 1 bis 5 sein'],
  ['Слишком много наград', 'Too many awards', 'Zu viele Auszeichnungen'],
  ['Слишком большой запрос', 'Request too large', 'Anfrage zu groß'],
  ['Неверный JSON', 'Invalid JSON', 'Ungültiges JSON'],
  ['Нужен вход', 'Sign-in required', 'Anmeldung erforderlich'],
  ['Только для тренера', 'Coach only', 'Nur für den Trainer'],
  ['Слишком много попыток. Подожди 10 минут.', 'Too many attempts. Wait 10 minutes.', 'Zu viele Versuche. Warte 10 Minuten.'],
  ['Неверный логин или пароль', 'Wrong login or password', 'Login oder Passwort falsch'],
  ['Нужен JSON', 'JSON required', 'JSON erforderlich'],
  ['Запрещено', 'Forbidden', 'Verboten'],
  ['Тренер уже создан', 'The coach already exists', 'Der Trainer existiert bereits'],
  ['Неверный код установки', 'Wrong setup code', 'Falscher Einrichtungscode'],
  ['Ребёнок не найден', 'Child not found', 'Kind nicht gefunden'],
  ['Доступ для этого ребёнка уже есть', 'This child already has access', 'Dieses Kind hat bereits einen Zugang'],
  ['Такой логин уже занят', 'This login is already taken', 'Dieses Login ist bereits vergeben'],
  ['Не найдено', 'Not found', 'Nicht gefunden'],
  ['Пустое сообщение', 'Empty message', 'Leere Nachricht'],
  ['Сообщение длиннее 1000 символов', 'Message is longer than 1000 characters', 'Nachricht ist länger als 1000 Zeichen'],
  ['У этого ребёнка нет доступа родителя', 'This child has no parent access', 'Dieses Kind hat keinen Elternzugang'],
  ['Слишком часто. Подожди минуту.', 'Too often. Wait a minute.', 'Zu oft. Warte eine Minute.'],
  ['Нужна картинка JPEG', 'JPEG image required', 'JPEG-Bild erforderlich'],
  ['Фото слишком большое', 'Photo is too large', 'Foto ist zu groß'],
  ['Это не JPEG', 'This is not a JPEG', 'Das ist kein JPEG'],
  ['Слишком много фото у одного ребёнка', 'Too many photos for one child', 'Zu viele Fotos für ein Kind'],
  ['Доступ не найден', 'Access not found', 'Zugang nicht gefunden'],
  ['Старый пароль неверный', 'Old password is wrong', 'Altes Passwort ist falsch'],
  ['Метод не поддерживается', 'Method not supported', 'Methode nicht unterstützt'],
  ['Неверный путь', 'Invalid path', 'Ungültiger Pfad'],
  ['Ошибка сервера', 'Server error', 'Serverfehler'],
];

const I18N = { ru: new Map(), en: new Map(), de: new Map(), back: new Map() };
for (const [ru, en, de] of DICT) {
  I18N.en.set(ru, en); I18N.de.set(ru, de);
  I18N.back.set(en, ru); I18N.back.set(de, ru);
}
let lang = (() => {
  try { const s = localStorage.getItem('gym-lang'); if (LANGS[s]) return s; } catch { /* без хранилища */ }
  const n = (navigator.language || 'ru').slice(0, 2).toLowerCase();
  return LANGS[n] ? n : 'ru';
})();
const LOC = () => LANGS[lang].loc;
/** Перевод русской строки; vars подставляются в {имя}. Принимает и уже переведённый текст. */
function T(s, vars) {
  const ru = I18N.back.get(s) || s;
  let r = lang === 'ru' ? ru : (I18N[lang].get(ru) || ru);
  if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return r;
}
function yearsText(n) {
  if (lang === 'en') return n + (n === 1 ? ' year' : ' years');
  if (lang === 'de') return n + (n === 1 ? ' Jahr' : ' Jahre');
  const a = n % 10, b = n % 100;
  return n + ' ' + ((a === 1 && b !== 11) ? 'год' : (a >= 2 && a <= 4 && (b < 10 || b >= 20)) ? 'года' : 'лет');
}
const langBar = () => '<div class="lang">' + Object.keys(LANGS).map((k) => `<button type="button" data-lang="${k}" class="${k === lang ? 'on' : ''}">${LANGS[k].name}</button>`).join('') + '</div>';

/* статические части страницы: запоминаем русский оригинал и подставляем перевод */
const STATIC_SKIP = '#view,#tabs,#seg,#menu,#kmenu,#bmenu,#auth,#chBody,#toast,#cst,#gTitle,#chTitle,#gDel';
const origText = new WeakMap();
function applyStatic() {
  document.documentElement.lang = lang;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.parentElement.closest(STATIC_SKIP) || n.parentElement.closest('script')) continue;
    const cur = n.nodeValue, key = cur.trim();
    if (!key) continue;
    const base = origText.get(n) || (I18N.back.get(key) ? cur.replace(key, I18N.back.get(key)) : cur);
    if (!/[А-Яа-яЁё]/.test(base)) continue;
    origText.set(n, base);
    const k = base.trim();
    n.nodeValue = base.replace(k, T(k));
  }
  for (const el of document.querySelectorAll('[placeholder],[aria-label]')) {
    if (el.closest(STATIC_SKIP)) continue;
    for (const a of ['placeholder', 'aria-label']) {
      if (!el.hasAttribute(a)) continue;
      const d = 'ru' + a.replace('-', '');
      if (!el.dataset[d]) el.dataset[d] = I18N.back.get(el.getAttribute(a)) || el.getAttribute(a);
      el.setAttribute(a, T(el.dataset[d]));
    }
  }
}
