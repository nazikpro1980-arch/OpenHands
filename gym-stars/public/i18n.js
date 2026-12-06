'use strict';
/* Переводы. Ключ — русский текст; {x} — подстановка. Русский возвращается как есть. */
const LANGS = { ru: { name: 'RU', loc: 'ru-RU' }, en: { name: 'EN', loc: 'en-GB' }, de: { name: 'DE', loc: 'de-DE' } };
const DICT = [
  // критерии и уровни
  ['Старание', 'Effort', 'Fleiß'],
  ['Натянутые носки', 'Pointed toes', 'Gestreckte Füße'],
  ['Техника', 'Technique', 'Technik'],
  ['Концентрация', 'Focus', 'Konzentration'],
  ['Новичок', 'Beginner', 'Anfängerin'],
  ['Грация', 'Grace', 'Anmut'],
  ['Звёздочка', 'Little star', 'Sternchen'],
  ['Мастер', 'Master', 'Meisterin'],
  ['Чемпионка', 'Champion', 'Championesse'],
  // общее
  ['Загрузка…', 'Loading…', 'Lädt…'],
  ['Нет связи с сервером', 'No connection to the server', 'Keine Verbindung zum Server'],
  ['Ошибка {n}', 'Error {n}', 'Fehler {n}'],
  ['Не удалось открыть фото', 'Could not open the photo', 'Foto konnte nicht geöffnet werden'],
  ['Сохранено', 'Saved', 'Gespeichert'],
  ['Сохраняю…', 'Saving…', 'Speichert…'],
  ['Не сохранено, нажми, чтобы повторить', 'Not saved, tap to retry', 'Nicht gespeichert, zum Wiederholen tippen'],
  ['Данные изменились на другом устройстве — обновил. Повтори действие.', 'Data changed on another device — refreshed. Please repeat the action.', 'Daten wurden auf einem anderen Gerät geändert — aktualisiert. Bitte wiederholen.'],
  ['Кабинет родителя', 'Parent area', 'Elternbereich'],
  ['Группа: {g}', 'Group: {g}', 'Gruppe: {g}'],
  ['Все дети', 'All children', 'Alle Kinder'],
  ['все дети', 'all children', 'alle Kinder'],
  ['Без группы', 'No group', 'Ohne Gruppe'],
  ['без группы', 'no group', 'ohne Gruppe'],
  ['Дети', 'Children', 'Kinder'],
  ['Рейтинг месяца', 'Monthly ranking', 'Monatsranking'],
  ['Добавить', 'Add', 'Hinzufügen'],
  ['В этой группе пока никого. Нажми «Добавить».', 'Nobody in this group yet. Tap “Add”.', 'In dieser Gruppe ist noch niemand. Tippe auf „Hinzufügen“.'],
  ['удалить', 'delete', 'löschen'],
  ['точно удалить?', 'really delete?', 'wirklich löschen?'],
  ['звёзд всего', 'stars total', 'Sterne gesamt'],
  ['тренировок', 'sessions', 'Trainings'],
  ['средняя', 'average', 'Schnitt'],
  ['До уровня «{l}» ещё {s}', '{s} to “{l}”', 'Noch {s} bis „{l}“'],
  ['Максимальный уровень', 'Top level reached', 'Höchstes Level erreicht'],
  ['Оценить тренировку', 'Rate the training', 'Training bewerten'],
  ['Была на тренировке', 'Attended the training', 'Beim Training anwesend'],
  ['Добавить фото', 'Add photo', 'Foto hinzufügen'],
  ['Загружаю…', 'Uploading…', 'Lädt hoch…'],
  ['Комментарий (необязательно)', 'Comment (optional)', 'Kommentar (optional)'],
  ['Сохранить оценки', 'Save ratings', 'Bewertungen speichern'],
  ['История', 'History', 'Verlauf'],
  ['не была', 'absent', 'fehlte'],
  ['Фото тренировки', 'Training photo', 'Trainingsfoto'],
  ['убрать', 'remove', 'entfernen'],
  ['Пока нет оценок', 'No ratings yet', 'Noch keine Bewertungen'],
  ['Сменить фото ребёнка', 'Change child photo', 'Kinderfoto ändern'],
  ['Убрать фото', 'Remove photo', 'Foto entfernen'],
  ['Поставь звёзды за все пункты', 'Give stars for every item', 'Vergib Sterne für alle Punkte'],
  ['Фото ещё загружается…', 'Photo is still uploading…', 'Foto wird noch hochgeladen…'],
  ['Выбери дату', 'Pick a date', 'Datum wählen'],
  ['Сохранено, +{s}', 'Saved, +{s}', 'Gespeichert, +{s}'],
  ['Отмечено: не была', 'Marked as absent', 'Als abwesend markiert'],
  ['Фото профиля убрано', 'Profile photo removed', 'Profilfoto entfernt'],
  ['Телефон: только цифры, +, пробелы, скобки и дефис', 'Phone: digits, +, spaces, brackets and hyphen only', 'Telefon: nur Ziffern, +, Leerzeichen, Klammern und Bindestrich'],
  ['Загружаю фото…', 'Uploading photo…', 'Foto wird hochgeladen…'],
  ['Фото профиля обновлено', 'Profile photo updated', 'Profilfoto aktualisiert'],
  ['Не больше 6 фото за тренировку', 'No more than 6 photos per training', 'Höchstens 6 Fotos pro Training'],
  ['Группа изменена', 'Group changed', 'Gruppe geändert'],
  ['Гимнастка месяца выбрана', 'Gymnast of the month chosen', 'Turnerin des Monats gewählt'],
  ['Сегодня уже оценена, можно изменить', 'Already rated today, you can edit it', 'Heute schon bewertet, kann geändert werden'],
  ['На {d} уже оценена, можно изменить', 'Already rated for {d}, you can edit it', 'Für {d} schon bewertet, kann geändert werden'],
  ['Обновить оценки', 'Update ratings', 'Bewertungen aktualisieren'],
  ['Обновлено, {s}', 'Updated, {s}', 'Aktualisiert, {s}'],
  // карточка о ребёнке
  ['Дата рождения', 'Date of birth', 'Geburtsdatum'],
  ['Родитель', 'Parent', 'Elternteil'],
  ['Телефон', 'Phone', 'Telefon'],
  ['О ребёнке', 'About the child', 'Über das Kind'],
  ['Имя', 'Name', 'Name'],
  ['Имя родителя', 'Parent name', 'Name des Elternteils'],
  ['Телефон родителя', 'Parent phone', 'Telefon der Eltern'],
  ['позвонить', 'call', 'anrufen'],
  ['убрать фото профиля', 'remove profile photo', 'Profilfoto entfernen'],
  ['Тренеры: {c}', 'Coaches: {c}', 'Trainer: {c}'],
  // доступ
  ['Доступ родителя', 'Parent access', 'Zugang der Eltern'],
  ['Логин: ', 'Login: ', 'Login: '],
  ['Пароль: ', 'Password: ', 'Passwort: '],
  ['Новый пароль (от {n} символов)', 'New password ({n}+ characters)', 'Neues Passwort (ab {n} Zeichen)'],
  ['Придумать пароль', 'Generate password', 'Passwort erzeugen'],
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
  ['пароль не сохранён — задай в карточке ребёнка', 'password not stored — set it in the child’s card', 'Passwort nicht gespeichert — in der Kinderkarte setzen'],
  // вход
  ['Художественная гимнастика', 'Rhythmic gymnastics', 'Rhythmische Sportgymnastik'],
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
  ['Больше всех звёзд', 'Most stars', 'Meiste Sterne'],
  ['Чаще всех ходит', 'Most regular', 'Am häufigsten dabei'],
  ['{n} из {t} тренировок', '{n} of {t} sessions', '{n} von {t} Trainings'],
  ['Самый большой прогресс', 'Biggest progress', 'Größter Fortschritt'],
  ['+{n} за тренировку', '+{n} per session', '+{n} pro Training'],
  ['Больше всех наград', 'Most awards', 'Meiste Auszeichnungen'],
  ['{n} раза', '{n} times', '{n} Mal'],
  ['Гимнастка месяца · {g}', 'Gymnast of the month · {g}', 'Turnerin des Monats · {g}'],
  ['пока не выбрана', 'not chosen yet', 'noch nicht gewählt'],
  ['Поздравляем', 'Congratulations', 'Glückwunsch'],
  ['По звёздам подходит: {n}', 'By stars it fits: {n}', 'Nach Sternen passt: {n}'],
  ['Нет оценок за этот месяц', 'No ratings this month', 'Keine Bewertungen in diesem Monat'],
  ['Звёзды', 'Stars', 'Sterne'],
  ['Трен.', 'Sess.', 'Tr.'],
  ['главный', 'head', 'Haupt'],
  ['Гимнастка месяца', 'Gymnast of the month', 'Turnerin des Monats'],
  ['В этой группе пока нет детей', 'No children in this group yet', 'In dieser Gruppe sind noch keine Kinder'],
  // меню групп
  ['Группы', 'Groups', 'Gruppen'],
  ['Изменить', 'Edit', 'Bearbeiten'],
  ['Новая группа', 'New group', 'Neue Gruppe'],
  ['Изменить группу', 'Edit group', 'Gruppe bearbeiten'],
  ['Группа сохранена', 'Group saved', 'Gruppe gespeichert'],
  ['Группа удалена', 'Group deleted', 'Gruppe gelöscht'],
  ['Точно удалить? Дети останутся без группы', 'Really delete? Children will stay without a group', 'Wirklich löschen? Die Kinder bleiben ohne Gruppe'],
  ['Удалить группу', 'Delete group', 'Gruppe löschen'],
  ['Тренеры группы', 'Group coaches', 'Gruppentrainer'],
  // облачко доступов
  ['Доступы', 'Access', 'Zugänge'],
  ['Тренер', 'Coach', 'Trainer'],
  ['Главный тренер', 'Head coach', 'Haupttrainer'],
  ['Тренеры', 'Coaches', 'Trainer'],
  ['Родители', 'Parents', 'Eltern'],
  ['Логин тренера', 'Coach login', 'Login des Trainers'],
  ['Добавить тренера', 'Add coach', 'Trainer hinzufügen'],
  ['Тренер добавлен. Логин: {l} · пароль: {p}', 'Coach added. Login: {l} · password: {p}', 'Trainer hinzugefügt. Login: {l} · Passwort: {p}'],
  ['Тренер удалён', 'Coach deleted', 'Trainer gelöscht'],
  ['Удалить', 'Delete', 'Löschen'],
  ['нет доступа', 'no access', 'kein Zugang'],
  ['Копировать', 'Copy', 'Kopieren'],
  ['Новый пароль', 'New password', 'Neues Passwort'],
  ['Детей пока нет', 'No children yet', 'Noch keine Kinder'],
  ['Сменить мой пароль', 'Change my password', 'Mein Passwort ändern'],
  ['{k}\nЛогин: {l}\nПароль: {p}', '{k}\nLogin: {l}\nPassword: {p}', '{k}\nLogin: {l}\nPasswort: {p}'],
  ['Скопировано', 'Copied', 'Kopiert'],
  ['Не удалось скопировать', 'Could not copy', 'Kopieren fehlgeschlagen'],
  // напоминания
  ['Напоминания', 'Reminders', 'Erinnerungen'],
  ['Сегодня', 'Today', 'Heute'],
  ['Завтра', 'Tomorrow', 'Morgen'],
  ['{w} день рождения — {n}', '{w} is the birthday of {n}', '{w} hat {n} Geburtstag'],
  ['Исполнится {y}', 'Turns {y}', 'Wird {y}'],
  [' · родитель: {p}', ' · parent: {p}', ' · Elternteil: {p}'],
  ['Позвонить', 'Call', 'Anrufen'],
  ['Написать', 'Message', 'Schreiben'],
  ['Открыть', 'Open', 'Öffnen'],
  ['Сейчас напоминаний нет', 'No reminders right now', 'Gerade keine Erinnerungen'],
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
  ['Прочитано', 'Read', 'Gelesen'],
  ['Отправлено', 'Sent', 'Gesendet'],
  // статический html
  ['Меню групп', 'Groups menu', 'Gruppenmenü'],
  ['Выйти', 'Log out', 'Abmelden'],
  ['Закрыть', 'Close', 'Schließen'],
  ['RSG Star System — художественная гимнастика', 'RSG Star System — rhythmic gymnastics', 'RSG Star System — Rhythmische Sportgymnastik'],
  ['Новая гимнастка', 'New gymnast', 'Neue Turnerin'],
  ['Имя ребёнка', 'Child’s name', 'Name des Kindes'],
  ['Доступ для родителя (можно создать позже)', 'Parent access (can be created later)', 'Elternzugang (kann später erstellt werden)'],
  ['Логин родителя', 'Parent login', 'Login der Eltern'],
  ['Пароль (от 6 символов)', 'Password (6+ characters)', 'Passwort (ab 6 Zeichen)'],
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
  ['Политика данных', 'Data policy', 'Datenschutz'],
  ['Условия использования', 'Terms of use', 'Nutzungsbedingungen'],
  // ответы сервера
  ['Логин: 3–30 символов (буквы, цифры, . _ -)', 'Login: 3–30 characters (letters, digits, . _ -)', 'Login: 3–30 Zeichen (Buchstaben, Ziffern, . _ -)'],
  ['Пароль: от 6 символов', 'Password: at least 6 characters', 'Passwort: mindestens 6 Zeichen'],
  ['Пароль: от {n} символов', 'Password: at least {n} characters', 'Passwort: mindestens {n} Zeichen'],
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
  ['Только для главного тренера', 'Head coach only', 'Nur für den Haupttrainer'],
  ['Тренер не найден', 'Coach not found', 'Trainer nicht gefunden'],
  ['Главного тренера менять нельзя', 'The head coach cannot be changed', 'Der Haupttrainer kann nicht geändert werden'],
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

/* Правовые тексты. Клуб меняет под себя. */
const LEGAL = {
  privacy: {
    ru: `<p><b>Кто обрабатывает данные.</b> Тренер клуба, который ведёт этот дневник. Сайт работает на его сервере, данные никуда больше не передаются и не используются для рекламы.</p>
<p><b>Что хранится.</b> Имя ребёнка, дата рождения, имя и телефон родителя, фото ребёнка и фото с тренировок, оценки, комментарии тренера, сообщения в чате, логины и пароли для входа.</p>
<p><b>Зачем.</b> Чтобы вести оценки и сообщать родителям о занятиях их ребёнка. Правовое основание — согласие родителя (ст. 6 (1) (a) GDPR), которое он даёт, получая доступ.</p>
<p><b>Кто видит.</b> Родитель видит только своего ребёнка. Тренеры видят детей клуба. Посторонним доступ закрыт, соединение защищено HTTPS, пароли хранятся в зашифрованном виде.</p>
<p><b>Сколько хранится.</b> Пока ребёнок занимается в клубе. После ухода данные удаляются по просьбе родителя или в конце сезона.</p>
<p><b>Права родителя.</b> Получить копию данных, исправить их, удалить, отозвать согласие и пожаловаться в надзорный орган. Для этого достаточно написать тренеру в чате или сказать лично.</p>
<p><b>Что хранит браузер.</b> Только вход (cookie сессии), выбранный язык и отметку о прочитанных напоминаниях. Счётчиков и слежки нет.</p>`,
    en: `<p><b>Who processes the data.</b> The club coach who keeps this diary. The site runs on their server; nothing is shared elsewhere or used for advertising.</p>
<p><b>What is stored.</b> Child’s name, date of birth, parent’s name and phone, child photo and training photos, ratings, coach comments, chat messages, logins and passwords.</p>
<p><b>Why.</b> To keep ratings and inform parents about their child’s training. Legal basis: the parent’s consent (Art. 6 (1) (a) GDPR), given when they receive access.</p>
<p><b>Who can see it.</b> A parent sees only their own child. Coaches see the club’s children. Outsiders have no access, the connection is HTTPS and passwords are stored encrypted.</p>
<p><b>How long.</b> While the child trains at the club. Afterwards the data is deleted at the parent’s request or at the end of the season.</p>
<p><b>Parent’s rights.</b> Get a copy of the data, correct it, delete it, withdraw consent and complain to a supervisory authority. Just write to the coach in the chat or ask in person.</p>
<p><b>Browser storage.</b> Only the sign-in cookie, the chosen language and which reminders were seen. No analytics, no tracking.</p>`,
    de: `<p><b>Wer die Daten verarbeitet.</b> Der Trainer des Vereins, der dieses Tagebuch führt. Die Seite läuft auf seinem Server; es wird nichts weitergegeben und nichts für Werbung genutzt.</p>
<p><b>Was gespeichert wird.</b> Name des Kindes, Geburtsdatum, Name und Telefon der Eltern, Kinderfoto und Trainingsfotos, Bewertungen, Kommentare des Trainers, Chatnachrichten, Logins und Passwörter.</p>
<p><b>Wozu.</b> Um Bewertungen zu führen und die Eltern über das Training ihres Kindes zu informieren. Rechtsgrundlage ist die Einwilligung der Eltern (Art. 6 Abs. 1 lit. a DSGVO), die sie mit dem Zugang erteilen.</p>
<p><b>Wer es sieht.</b> Eltern sehen nur ihr eigenes Kind. Trainer sehen die Kinder des Vereins. Für Außenstehende ist der Zugang gesperrt, die Verbindung läuft über HTTPS, Passwörter werden verschlüsselt gespeichert.</p>
<p><b>Wie lange.</b> Solange das Kind im Verein trainiert. Danach werden die Daten auf Wunsch der Eltern oder zum Saisonende gelöscht.</p>
<p><b>Rechte der Eltern.</b> Auskunft, Berichtigung, Löschung, Widerruf der Einwilligung und Beschwerde bei einer Aufsichtsbehörde. Dafür genügt eine Nachricht an den Trainer im Chat oder persönlich.</p>
<p><b>Browser-Speicher.</b> Nur das Anmelde-Cookie, die gewählte Sprache und gelesene Erinnerungen. Keine Statistik, kein Tracking.</p>`,
  },
  terms: {
    ru: `<p><b>Что это.</b> Внутренний дневник тренировок клуба. Он не продаётся и не заменяет договор с клубом: оплата, расписание и соревнования решаются отдельно.</p>
<p><b>Доступ.</b> Логин и пароль выдаёт тренер, они личные. Передавать их другим нельзя. Если пароль узнал посторонний, скажи тренеру, он выдаст новый.</p>
<p><b>Фото.</b> Тренер выкладывает фото только с тренировок и только для родителя этого ребёнка. Сохранять их себе можно, публиковать чужих детей в сети нельзя.</p>
<p><b>Оценки.</b> Звёзды — способ поддержать ребёнка, а не официальная аттестация. Тренер может их исправить.</p>
<p><b>Чат.</b> Для вопросов о тренировках, без рекламы и грубости. Тренер отвечает, когда освободится; срочное лучше по телефону.</p>
<p><b>Работа сервиса.</b> Сайт может быть недоступен во время обновлений. Копии данных делаются регулярно, но полную сохранность при поломке оборудования гарантировать нельзя.</p>`,
    en: `<p><b>What this is.</b> The club’s internal training diary. It is not sold and does not replace your contract with the club: fees, schedule and competitions are agreed separately.</p>
<p><b>Access.</b> The coach issues your login and password and they are personal. Do not pass them on. If someone else learns your password, tell the coach and you will get a new one.</p>
<p><b>Photos.</b> The coach posts training photos only, and only for that child’s parent. You may save them; publishing other people’s children online is not allowed.</p>
<p><b>Ratings.</b> Stars are a way to encourage a child, not an official assessment. The coach may correct them.</p>
<p><b>Chat.</b> For questions about training, with no advertising and no abuse. The coach replies when free; for anything urgent, call.</p>
<p><b>Service.</b> The site may be unavailable during updates. Data is backed up regularly, but full safety cannot be guaranteed if hardware fails.</p>`,
    de: `<p><b>Worum es geht.</b> Das interne Trainingstagebuch des Vereins. Es wird nicht verkauft und ersetzt keinen Vertrag mit dem Verein: Beiträge, Zeitplan und Wettkämpfe werden getrennt vereinbart.</p>
<p><b>Zugang.</b> Login und Passwort vergibt der Trainer, sie sind persönlich. Gib sie nicht weiter. Wenn jemand Fremdes das Passwort kennt, sag dem Trainer Bescheid, du bekommst ein neues.</p>
<p><b>Fotos.</b> Der Trainer stellt nur Trainingsfotos ein und nur für die Eltern des jeweiligen Kindes. Speichern ist erlaubt, fremde Kinder im Netz zu veröffentlichen nicht.</p>
<p><b>Bewertungen.</b> Sterne sind Ermutigung für das Kind, keine offizielle Beurteilung. Der Trainer kann sie korrigieren.</p>
<p><b>Chat.</b> Für Fragen zum Training, ohne Werbung und ohne Beleidigungen. Der Trainer antwortet, sobald er Zeit hat; Dringendes besser telefonisch.</p>
<p><b>Betrieb.</b> Die Seite kann während Updates nicht erreichbar sein. Daten werden regelmäßig gesichert, bei einem Hardwaredefekt ist vollständige Sicherheit aber nicht garantiert.</p>`,
  },
};

/* Тонкие иконки одного стиля. */
const ICONS = {
  star: '<path d="M12 3.2l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 17l-5.3 2.9 1.1-6.1L3.4 9.6l6-.8z"/>',
  camera: '<path d="M3 8h3.5L8 5.5h8L17.5 8H21v12H3z"/><circle cx="12" cy="13.5" r="3.6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  copy: '<rect x="9" y="9" width="11" height="11"/><path d="M15 6H5a1 1 0 00-1 1v10"/>',
  trash: '<path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  refresh: '<path d="M20 12a8 8 0 11-2.6-5.9M20 4v5h-5"/>',
  edit: '<path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17z"/>',
  phone: '<path d="M7 3h3l2 5-2.5 1.5a12 12 0 005 5L16 12l5 2v3a2 2 0 01-2.2 2A17 17 0 013 5.2 2 2 0 015 3z"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M9 20h6M12 14v6"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
};
const ic = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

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
/** «1 звезда / 2 звезды / 5 звёзд» — с правильным склонением. */
function starsText(n) {
  if (lang === 'en') return n + (n === 1 ? ' star' : ' stars');
  if (lang === 'de') return n + (n === 1 ? ' Stern' : ' Sterne');
  const a = n % 10, b = n % 100;
  return n + ' ' + ((a === 1 && b !== 11) ? 'звезда' : (a >= 2 && a <= 4 && (b < 10 || b >= 20)) ? 'звезды' : 'звёзд');
}
const langBar = () => '<div class="lang">' + Object.keys(LANGS).map((k) => `<button type="button" data-lang="${k}" class="${k === lang ? 'on' : ''}">${LANGS[k].name}</button>`).join('') + '</div>';

/* статические части страницы: запоминаем русский оригинал и подставляем перевод */
const STATIC_SKIP = '#view,#tabs,#seg,#menu,#kmenu,#bmenu,#auth,#chBody,#toast,#cst,#gTitle,#chTitle,#gDel,#legalTitle,#legalBody';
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
