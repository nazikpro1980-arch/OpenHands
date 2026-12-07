'use strict';
/* Переводы. Ключ — русский текст; {x} — подстановка. Русский возвращается как есть. */
const LANGS = { ru: { name: 'RU', loc: 'ru-RU' }, en: { name: 'EN', loc: 'en-GB' }, de: { name: 'DE', loc: 'de-DE' } };
const DICT = [
  // сезоны
  ['Оформление', 'Theme', 'Design'],
  ['Сезонное', 'Seasonal', 'Saisonal'],
  ['Без сезона', 'No season', 'Ohne Saison'],
  ['❄️ Зима', '❄️ Winter', '❄️ Winter'],
  ['🌸 Весна', '🌸 Spring', '🌸 Frühling'],
  ['☀️ Лето', '☀️ Summer', '☀️ Sommer'],
  ['🍂 Осень', '🍂 Autumn', '🍂 Herbst'],
  // награды и наклейки
  ['Награды', 'Awards', 'Auszeichnungen'],
  ['Первые 10 звёзд', 'First 10 stars', 'Erste 10 Sterne'],
  ['50 звёзд', '50 stars', '50 Sterne'],
  ['100 звёзд', '100 stars', '100 Sterne'],
  ['250 звёзд', '250 stars', '250 Sterne'],
  ['10 тренировок', '10 sessions', '10 Trainings'],
  ['30 тренировок', '30 sessions', '30 Trainings'],
  ['5 тренировок подряд', '5 sessions in a row', '5 Trainings in Folge'],
  ['Идеальная тренировка', 'Perfect session', 'Perfektes Training'],
  ['5 идеальных тренировок', '5 perfect sessions', '5 perfekte Trainings'],
  ['Носочки балерины', 'Ballerina toes', 'Ballerina-Füße'],
  ['Год в зале', 'A year in the gym', 'Ein Jahr in der Halle'],
  ['Наклейки', 'Stickers', 'Sticker'],
  ['Наклейки от тренера', 'Stickers from the coach', 'Sticker von der Trainerin'],
  ['Пока ни одной — их ставит тренер.', 'None yet — the coach adds them.', 'Noch keine — die Trainerin vergibt sie.'],
  ['Поставить', 'Add', 'Vergeben'],
  ['Наклейки · {n}', 'Stickers · {n}', 'Sticker · {n}'],
  ['Нажми на наклейку, чтобы поставить или убрать.', 'Tap a sticker to add or remove it.', 'Tippe einen Sticker an, um ihn zu vergeben oder zu entfernen.'],
  ['Наклейка поставлена', 'Sticker added', 'Sticker vergeben'],
  ['Больше наклеек не поместится', 'No room for more stickers', 'Kein Platz für weitere Sticker'],
  ['Готово', 'Done', 'Fertig'],
  ['Красивая причёска', 'Lovely hair', 'Schöne Frisur'],
  ['Молодец', 'Well done', 'Gut gemacht'],
  ['Очень старалась', 'Tried really hard', 'Hat sich sehr bemüht'],
  ['Победа на турнире', 'Competition win', 'Wettkampfsieg'],
  ['Первое место', 'First place', 'Erster Platz'],
  ['Чистая техника', 'Clean technique', 'Saubere Technik'],
  ['Лёгкость', 'Lightness', 'Leichtigkeit'],
  ['Хорошее настроение', 'Good mood', 'Gute Laune'],
  ['С днём рождения', 'Happy birthday', 'Alles Gute zum Geburtstag'],
  ['Большой прогресс', 'Big progress', 'Großer Fortschritt'],
  ['Помогала подругам', 'Helped her friends', 'Hat den Freundinnen geholfen'],
  ['Быстро учится', 'Learns fast', 'Lernt schnell'],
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
  ['Выбери тренера', 'Choose a coach', 'Wähle eine Trainerin'],
  ['Тренер {c}', 'Coach {c}', 'Trainer {c}'],
  ['Тренер', 'Coach', 'Trainer'],
  ['Вход для родителей', 'Parent sign-in', 'Login für Eltern'],
  ['Вход для тренера', 'Coach sign-in', 'Login für Trainer'],
  ['Я тренер', 'I am a coach', 'Ich bin Trainer'],
  ['Я родитель', 'I am a parent', 'Ich bin ein Elternteil'],
  ['Логин и пароль выдаёт тренер.', 'Your coach gives you the login and password.', 'Login und Passwort bekommst du von der Trainerin.'],
  ['Тренер входит по своему логину и паролю.', 'Coaches sign in with their own login and password.', 'Trainerinnen melden sich mit ihrem eigenen Login an.'],
  ['Это аккаунт тренера — войди через «Я тренер»', 'This is a coach account — use “I am a coach”.', 'Das ist ein Trainer-Konto — nutze „Ich bin Trainer“.'],
  ['Это аккаунт родителя — войди на странице для родителей', 'This is a parent account — use the parent sign-in.', 'Das ist ein Eltern-Konto — nutze den Eltern-Login.'],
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
  ['Пароль (от 8 символов)', 'Password (6+ characters)', 'Passwort (ab 6 Zeichen)'],
  ['Отмена', 'Cancel', 'Abbrechen'],
  ['Группа', 'Group', 'Gruppe'],
  ['Название (например, Младшая)', 'Name (e.g. Juniors)', 'Name (z. B. Jüngere)'],
  ['Сохранить', 'Save', 'Speichern'],
  ['Мой пароль', 'My password', 'Mein Passwort'],
  ['Старый пароль', 'Old password', 'Altes Passwort'],
  ['Новый пароль (от 10 символов)', 'New password (6+ characters)', 'Neues Passwort (ab 6 Zeichen)'],
  ['Сменить', 'Change', 'Ändern'],
  ['Выйти из аккаунта?', 'Log out of the account?', 'Vom Konto abmelden?'],
  ['Да, выйти', 'Yes, log out', 'Ja, abmelden'],
  ['Остаться', 'Stay', 'Bleiben'],
  ['Политика данных', 'Data policy', 'Datenschutz'],
  ['Условия использования', 'Terms of use', 'Nutzungsbedingungen'],
  // ответы сервера
  ['Логин: 3–30 символов (буквы, цифры, . _ -)', 'Login: 3–30 characters (letters, digits, . _ -)', 'Login: 3–30 Zeichen (Buchstaben, Ziffern, . _ -)'],
  ['Пароль: от 8 символов', 'Password: at least 8 characters', 'Passwort: mindestens 8 Zeichen'],
  ['Пароль: от 10 символов', 'Password: at least 10 characters', 'Passwort: mindestens 10 Zeichen'],
  ['Пароль не должен совпадать с логином', 'The password must not match the login', 'Das Passwort darf nicht dem Login entsprechen'],
  ['Такой пароль слишком простой, придумай другой', 'That password is too easy to guess, pick another', 'Dieses Passwort ist zu einfach, wähle ein anderes'],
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
  bow: '<path d="M11 12 3.2 7v10zM13 12l7.8-5v10z"/><circle cx="12" cy="12" r="2.2"/><path d="M10.8 13.9 9 19.4a.9.9 0 0 0 1.7.6l1.3-4 1.3 4a.9.9 0 0 0 1.7-.6l-1.8-5.5z"/>',
  flower: '<circle cx="12" cy="7.2" r="3"/><circle cx="16.6" cy="10.5" r="3"/><circle cx="14.8" cy="15.9" r="3"/><circle cx="9.2" cy="15.9" r="3"/><circle cx="7.4" cy="10.5" r="3"/><circle cx="12" cy="11.8" r="1.9"/>',
  heart: '<path d="M12 20.2S4.6 15.6 4.6 10.5A3.9 3.9 0 0 1 12 8.4a3.9 3.9 0 0 1 7.4 2.1c0 5.1-7.4 9.7-7.4 9.7Z"/>',
  key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M15 12v2"/>',
  cake: '<path d="M4.5 20h15v-6.5h-15zM4.5 15.5c1.8 1.4 3.2-1 5-1s3.2 2.4 5 1 3.2-1 5 0M8 13.5v-3M12 13.5v-3.5M16 13.5v-3M12 6.4c.9-.9.9-1.9 0-2.6-.9.7-.9 1.7 0 2.6Z"/>',
  crown: '<path d="M4 18.5h16l1.2-10-5.6 4L12 6l-3.6 6.5-5.6-4zM4.6 15h14.8"/>',
};
/* силуэты гимнасток, обведённые по фото-референсу */
const GYM = {
  ribbon: { w: 114.4, d: 'M43.9 0.3C44.3 -0.1 45.3 0 45.8 0.3C46.2 0.6 46.6 0.8 46.4 1.8C46.3 2.9 44.8 5.8 44.9 6.6C45.1 7.5 47.9 5.6 47.4 6.9C46.9 8.1 43.2 12.2 42.1 13.9C41 15.6 41 16.2 40.8 17.1C40.7 18 41.4 18 41.2 19.3C41 20.5 40.3 20.9 39.6 24.6C38.9 28.2 37.3 38.3 36.9 41.2C36.6 44 37.4 41.8 37.7 41.8C38 41.7 38.3 42 38.8 41C39.3 40.1 39.5 37 40.6 36.2C41.8 35.4 44.9 36 46 36.4C47 36.8 46.3 37.6 47 38.4C47.7 39.2 49.5 40.1 50.2 41.3C51 42.4 51.6 44.2 51.5 45.4C51.5 46.7 50.1 48.1 50.1 48.9C50.2 49.7 50.8 50.2 52 50.3C53.2 50.4 55.6 50.2 57.4 49.7C59.2 49.1 61 49.1 62.8 47C64.7 44.9 65.2 40.9 68.5 37.1C71.8 33.2 80.2 27.2 82.6 24C85 20.8 82.3 19.2 83.1 17.7C83.8 16.2 86.1 16.1 87.2 15C88.3 13.9 88.8 11.7 89.5 11.2C90.2 10.6 91.1 10.9 91.4 11.6C91.8 12.4 92 13.6 91.4 15.6C90.8 17.5 90.1 19.2 87.8 23.1C85.4 26.9 79.3 35.7 77.4 38.6C75.5 41.5 76.6 40 76.5 40.4C76.5 40.8 76.4 41.3 77.1 41.2C77.8 41.1 78.6 41.7 80.8 39.8C83 37.9 86.6 32.8 90.2 29.6C93.9 26.4 99.1 23.5 102.7 20.5C106.3 17.6 110.1 13.6 111.8 11.8C113.6 10 113.1 10.6 113.4 9.7C113.7 8.8 114.1 7.5 113.4 6.3C112.7 5.1 109.7 3.3 109.3 2.7C108.8 2.1 110 2.2 110.9 2.7C111.8 3.2 113.9 4.4 114.5 5.6C115.2 6.8 115.1 8.6 114.6 9.9C114.2 11.3 113.7 11.8 112 13.6C110.4 15.4 107.8 18.2 104.7 20.7C101.7 23.2 97.9 24.9 93.8 28.7C89.6 32.4 82.4 40.4 79.9 43.2C77.4 45.9 80 44.4 78.8 45.3C77.5 46.2 75.3 44.9 72.3 48.3C69.3 51.8 64 61.8 60.9 65.8C57.9 69.7 55.5 70.6 54 72.1C52.6 73.6 52.6 71 52.2 74.7C51.9 78.4 50 90.2 51.9 94.2C53.7 98.2 60.7 97.5 63.2 98.9C65.8 100.2 66.2 101.3 67 102.4C67.8 103.5 67.9 104.4 67.9 105.3C68 106.2 67.8 106.8 67.2 107.6C66.6 108.3 65.4 109.3 64.5 109.9C63.5 110.5 63.4 110.7 61.5 111.2C59.5 111.6 55.2 110.5 52.9 112.6C50.7 114.6 48.8 121.1 47.9 123.4C47 125.7 47.3 125.1 47.3 126.4C47.3 127.7 48.4 129.9 47.8 131.2C47.2 132.5 44.6 133.2 43.6 134.5C42.6 135.7 42.6 137.7 41.8 138.6C41 139.6 39.4 140.2 38.8 140.2C38.1 140.2 37.7 139.2 37.7 138.4C37.8 137.6 38.7 136.7 38.9 135.5C39.2 134.3 38.8 132.6 39.2 131.3C39.5 130 40.8 128.5 41 127.6C41.1 126.7 39.8 126.6 40.1 126.1C40.3 125.5 41.5 125.9 42.3 124.3C43.1 122.7 44.3 118.5 44.8 116.4C45.3 114.3 47.9 113.2 45.2 111.7C42.4 110.1 33.3 108.9 28.5 107.3C23.6 105.6 18.7 102 16.1 101.7C13.5 101.4 13.2 104 12.7 105.6C12.1 107.1 11.8 109.1 12.7 110.9C13.5 112.8 15.7 114.9 18 116.7C20.3 118.5 25.4 120.7 26.6 121.6C27.8 122.4 26.3 122.4 25.2 122.1C24.1 121.7 22.1 120.9 20 119.4C17.8 118 14 114.8 12.5 113.3C11.1 111.7 11.4 111.4 11.2 110.2C11 108.9 10.7 107.4 11.2 106C11.8 104.6 14 102.5 14.5 101.6C15.1 100.7 15.3 101.2 14.5 100.5C13.8 99.8 11.6 98.8 10.1 97.4C8.5 96.1 6.7 94.6 5.2 92.6C3.8 90.5 1.7 86.6 1.2 85.2C0.7 83.9 1 83.1 2.2 84.5C3.3 85.8 5.8 91 8.1 93.6C10.3 96.1 12.7 99.6 15.8 99.8C19 100 24.4 96 27.2 95C30 94 30.1 93.9 32.5 93.8C34.9 93.6 39.9 94.1 41.5 94.1C43.2 94 42.3 94.1 42.4 93.3C42.5 92.5 43 91.9 42.4 89.3C41.8 86.7 40.7 80.4 38.8 77.9C36.8 75.4 32.8 75.6 30.7 74.2C28.6 72.8 27.1 71.2 25.9 69.6C24.7 68.1 24.1 67.3 23.4 64.9C22.7 62.5 21.8 57.4 21.7 55.4C21.7 53.4 22 53.9 23.1 52.9C24.1 51.9 26.8 50.8 28 49.6C29.3 48.3 29.3 49.6 30.4 45.6C31.5 41.5 34.1 28.9 34.7 25.3C35.3 21.7 33.8 24.5 33.9 24C34 23.4 34.2 24.9 35.2 22.2C36.3 19.6 38.9 11.3 40.2 8C41.6 4.7 42.9 3.8 43.6 2.6C44.2 1.3 43.6 0.7 43.9 0.3ZM53.8 54.2C51.6 54.4 44.6 54.8 41.8 55.2C39.1 55.6 38.2 55.9 37.2 56.5C36.2 57.1 36 57.9 35.7 58.9C35.5 59.8 35.4 61.2 35.8 62C36.2 62.9 36.3 64.3 38.1 63.9C39.9 63.5 44.6 60.5 46.5 59.7C48.4 59 48.1 60.1 49.4 59.4C50.8 58.6 53.9 56.1 54.8 55.2C55.8 54.4 55.3 54.4 55.1 54.3C54.9 54.1 56 54 53.8 54.2ZM41 94.4C38.9 94.3 33 95 30.5 95.4C28 95.8 27.4 96.2 26 96.6C24.6 97 23.4 97.3 22.1 98C20.8 98.7 17.2 99.3 18.3 100.6C19.3 101.9 24.1 104.2 28.5 105.6C32.9 107.1 41.8 109 44.6 109.5C47.4 110.1 45.6 110 45.4 108.8C45.3 107.6 44 104.4 43.6 102.2C43.3 100.1 43.8 97.3 43.4 96C43 94.7 43.2 94.5 41 94.4ZM52.2 96.4C51.5 96.5 51.6 96.6 51.5 97.4C51.5 98.2 51.5 98.9 51.7 101C52 103.2 52.4 108.6 53.1 110.2C53.8 111.8 54.2 110.7 55.8 110.6C57.4 110.4 60.8 109.9 62.5 109.3C64.1 108.7 64.9 107.7 65.6 107C66.3 106.2 66.9 105.8 66.5 104.8C66.1 103.7 64.9 101.9 63.1 100.6C61.4 99.3 57.6 97.6 55.7 96.9C53.9 96.2 52.9 96.3 52.2 96.4Z' },
  hoop: { w: 87.6, d: 'M14 0.3C14.4 -0.5 14.8 -0.1 15.2 0.3C15.7 0.6 16.4 1.1 16.5 2.2C16.6 3.2 15.6 5.9 15.8 6.5C16.1 7 17.5 5.5 18 5.4C18.5 5.3 19 4.7 18.6 5.9C18.2 7.2 15.7 10 15.5 12.8C15.3 15.6 17.1 19.8 17.4 22.6C17.8 25.5 17.3 28.7 17.7 30C18.1 31.3 18.4 31.2 19.8 30.5C21.1 29.8 24.5 26.6 25.8 25.8C27.2 25.1 27.1 25.7 27.8 25.8C28.4 26 29.1 26.3 29.7 27C30.2 27.6 30.5 29.3 31.1 30C31.7 30.7 32.8 30.7 33.3 31.1C33.9 31.6 34.3 31.7 34.5 32.7C34.7 33.6 34.6 36.1 34.5 37C34.4 37.8 34.4 37.6 34 37.7C33.5 37.8 32.6 37.3 31.7 37.6C30.9 37.9 29.8 39.1 28.8 39.5C27.8 39.9 26.2 39.7 25.5 40.1C24.9 40.6 25 41.5 25 42C25 42.4 24.9 42.6 25.7 42.7C26.4 42.9 27.5 42.4 29.5 42.8C31.6 43.1 36.2 44.5 38.1 44.9C40.1 45.2 40.6 45.1 41.3 44.7C42.1 44.3 42.2 44.4 42.7 42.3C43.1 40.3 42.9 35.9 44 32.3C45.1 28.6 48.1 24 49.1 20.3C50.2 16.6 49.8 12.5 50.5 10C51.2 7.6 52.6 6.4 53.4 5.7C54.2 5 55 4.9 55.3 5.8C55.5 6.8 55.4 8.3 54.8 11.2C54.3 14.1 52.9 17.7 51.9 23.4C50.8 29 49 41.4 48.7 45.2C48.4 48.9 48.9 45.8 49.9 45.9C50.9 46.1 52.3 45.6 54.5 46.2C56.7 46.7 60.8 48.3 63 49.4C65.2 50.5 66.6 51.6 67.6 52.6C68.7 53.6 67.3 53.5 69.1 55.3C70.8 57 75.9 61 78 63.1C80 65.1 80.2 65.8 81.3 67.6C82.4 69.3 83.5 70.8 84.5 73.4C85.6 76.1 87.2 79.5 87.8 83.4C88.3 87.3 88.2 93.4 87.8 96.9C87.4 100.4 86.4 102.2 85.5 104.5C84.6 106.9 84 108.6 82.4 111.1C80.8 113.6 78.2 117.1 75.7 119.7C73.1 122.2 70.3 124.4 67.3 126.2C64.2 128 60.8 129.5 57.3 130.5C53.7 131.5 49.4 132.1 46 132.3C42.5 132.6 38.6 131.5 36.8 131.9C35 132.2 35.5 133.2 35.2 134.4C34.8 135.5 34.8 137.6 34.5 138.6C34.3 139.5 34.2 139.9 33.5 140.2C32.8 140.4 30.6 141.5 30.3 140C30 138.4 32.7 132.9 31.8 131C31 129 27.4 129.5 25 128.4C22.6 127.2 20.5 126.4 17.7 124.1C14.9 121.8 10.3 117.3 8 114.4C5.6 111.5 4.7 109.6 3.4 106.5C2.1 103.4 0.7 99.4 0.2 95.8C-0.3 92.2 -0.2 87.9 0.2 84.6C0.6 81.3 1.5 78.9 2.6 76.1C3.6 73.3 4.8 70.5 6.7 67.7C8.5 64.9 12.7 61.6 13.9 59.3C15.1 57 13.6 56 14.1 54.2C14.6 52.4 16.9 51 16.9 48.6C16.9 46.2 14.9 42.8 14.1 39.5C13.3 36.3 12.1 31.9 11.9 29.2C11.7 26.5 12.7 27.5 12.8 23.5C12.9 19.5 12.3 8.9 12.5 5C12.7 1.1 13.5 1 14 0.3ZM48 51C46.3 51 47.6 49.6 46.5 52.4C45.5 55.3 43.3 64.5 42 68.2C40.7 71.8 39.6 72.2 38.9 74.5C38.2 76.8 38.1 78.6 37.8 82C37.5 85.4 37.2 91.7 37.2 94.9C37.3 98.1 37.5 99 38 101.2C38.4 103.3 39.6 105.7 39.9 107.8C40.2 109.8 40.6 110.1 39.9 113.5C39.2 116.8 35.8 125.1 35.6 127.7C35.4 130.3 36.7 128.8 38.7 129.1C40.7 129.4 45.2 129.5 47.7 129.3C50.3 129.2 51.9 128.8 54.1 128.2C56.3 127.7 58.7 126.8 60.9 125.9C63 124.9 65.3 123.6 67.1 122.5C68.8 121.4 69.4 121.3 71.4 119.3C73.3 117.3 77 113.3 78.8 110.7C80.7 108.2 81.3 106.5 82.2 104.1C83.2 101.8 84 98.9 84.4 96.5C84.9 94.1 85 91.9 85 89.6C84.9 87.3 84.7 84.8 84.2 82.5C83.7 80.2 83.1 78 82 75.6C81 73.2 79.5 70.5 77.9 68.2C76.2 65.9 74.4 63.7 72.2 61.8C70 59.8 67.3 57.8 64.8 56.3C62.2 54.8 59.5 53.7 56.8 52.8C54 51.9 49.8 51.1 48 51ZM35.8 51.7C34.7 51.9 32.1 52.5 30.9 53C29.7 53.4 29 53.4 28.7 54.4C28.4 55.4 28.7 57.8 29.1 59.1C29.4 60.4 30.5 61.7 31.1 62.1C31.6 62.5 31.1 63.1 32.2 61.6C33.3 60 36.7 54.3 37.5 52.7C38.4 51 37.6 51.9 37.3 51.7C37.1 51.6 36.9 51.5 35.8 51.7ZM16.2 61.6C13.6 61.8 10.9 67.3 9 70.2C7.1 73.1 5.8 76.2 4.8 79.1C3.9 82 3.6 84.9 3.4 87.6C3.2 90.4 3.4 93.3 3.6 95.5C3.8 97.6 3.7 98 4.7 100.4C5.6 102.9 7.1 107.2 9.1 110.4C11.2 113.5 14.4 117 16.8 119.3C19.1 121.5 20.7 122.6 23.2 123.9C25.7 125.2 30.2 126.7 31.7 127.2C33.2 127.6 32.1 129 32.2 126.5C32.4 123.9 33.3 119.8 32.8 111.7C32.2 103.5 30.2 84.6 28.8 77.5C27.5 70.4 26.7 71.9 24.6 69.2C22.5 66.6 18.8 61.5 16.2 61.6Z' },
  leap: { w: 233.3, d: 'M115 1.3C117.2 1.7 118.6 4.1 122.5 4.9C126.3 5.6 133 4.5 138.2 5.8C143.5 7.1 148.8 9.5 153.7 12.5C158.7 15.5 164.5 20.3 168 23.6C171.5 26.8 172.8 29 174.8 32.1C176.7 35.1 178.4 37.7 179.9 41.9C181.4 46.1 183.2 52.6 183.8 57.4C184.3 62.1 184.4 65.5 183.5 70.5C182.5 75.6 181 82.1 178 87.9C175.1 93.6 166.8 102.4 165.9 105.2C164.9 108 170 104.5 172.3 104.6C174.5 104.7 174.3 103.4 179.4 105.8C184.4 108.3 194.3 115.5 202.6 119.2C210.9 122.9 224.2 125.9 229.2 128C234.2 130.1 232.4 130.8 232.7 132C233 133.2 233.2 134.9 231.1 135.2C229 135.5 223.5 133.5 220.1 133.7C216.6 133.8 212.5 136.4 210.3 135.9C208.2 135.5 208.3 132.2 207.2 131C206.1 129.8 206.9 129.7 203.9 128.9C200.8 128 193.2 127.5 189.1 126.1C184.9 124.6 181.3 121.3 178.9 120.1C176.5 118.9 176.8 118.7 174.9 119C173 119.2 172.9 118.7 167.5 121.7C162 124.6 148.2 133.4 142.3 136.5C136.4 139.6 134.9 139.7 131.9 140.3C128.9 140.9 126 140.5 124.2 140.3C122.4 140 123.6 139.1 121 138.6C118.3 138.1 116.6 139.9 108.4 137C100.2 134.1 78.8 123.8 71.7 121.3C64.6 118.7 69.5 120.5 65.8 121.7C62.1 122.9 54.8 127 49.5 128.4C44.2 129.9 37.4 128.9 33.8 130.3C30.2 131.7 29.1 135.4 27.7 136.6C26.3 137.8 27.2 137.7 25.3 137.4C23.5 137 19.4 134.6 16.7 134.5C14 134.5 11.1 136.7 8.9 137.1C6.7 137.5 4.9 137.4 3.5 137.1C2.1 136.8 1 136.1 0.5 135.5C0 134.8 -1 134.4 0.4 133.2C1.8 132 2.4 130.6 9 128.3C15.7 125.9 30.2 122.7 40.2 119.2C50.2 115.7 63.1 109.5 68.9 107.3C74.8 105 73.6 105.9 75.5 105.8C77.4 105.6 79.4 106.2 80.1 106.1C80.9 105.9 81.6 106.6 80.1 104.8C78.7 102.9 73.9 98.9 71.3 95C68.6 91 65.8 84.5 64.3 81.1C62.9 77.7 63 78.3 62.5 74.6C62.1 70.8 61.4 63.7 61.7 58.8C61.9 53.8 63 49.2 64.3 45C65.6 40.8 66.4 38 69.5 33.5C72.7 29 79.5 21.6 83.2 18.1C86.9 14.6 88.1 14.5 91.6 12.7C95.2 10.8 101.5 8.8 104.5 7.1C107.4 5.4 107.5 3.4 109.3 2.4C111 1.4 112.8 0.8 115 1.3ZM111.8 10.1C108.7 10.8 100.1 13.8 96.3 15.4C92.5 17 91.6 17.8 88.9 19.8C86.3 21.8 83.1 24.1 80.2 27.4C77.3 30.8 73.6 36.3 71.5 39.9C69.5 43.4 69 45.6 68.1 48.5C67.2 51.4 66.5 53.3 66.3 57C66 60.8 66.3 67.7 66.6 71.1C66.9 74.6 67 74.7 68.1 77.7C69.2 80.7 71.6 86.2 73.3 89.2C74.9 92.2 75.6 93 78 95.7C80.4 98.4 84.7 102.7 87.8 105.2C90.8 107.7 93.5 109 96.3 110.5C99.2 112 103.2 113.6 104.9 114C106.6 114.5 106 114.1 106.7 113.3C107.3 112.5 108.2 110.8 108.8 109.1C109.4 107.4 110.6 107 110 103.1C109.4 99.3 105.9 90 105.2 85.8C104.4 81.7 106 80.2 105.6 78.2C105.3 76.1 103.5 76 103.2 73.4C102.8 70.9 102.5 69.4 103.7 62.8C105 56.3 108.3 42 110.7 34.1C113.2 26.2 117.7 19.4 118.4 15.6C119.1 11.7 116.1 12.1 115 11.2C113.9 10.3 114.9 9.4 111.8 10.1ZM133.7 11C132 11.5 129.6 13.4 128.7 14.3C127.8 15.2 126.8 12.7 128.2 16.4C129.6 20.1 134.2 27.9 137 36.4C139.8 44.9 143.7 60.9 144.9 67.1C146 73.3 144.6 71.7 143.9 73.6C143.3 75.6 141.4 77 140.9 79C140.4 80.9 141.7 81.4 141.1 85.5C140.5 89.7 137.5 99.5 137.1 104C136.8 108.5 138.3 110.6 138.9 112.2C139.6 113.9 138.9 114.4 141.1 113.8C143.4 113.2 149.5 110.2 152.6 108.5C155.7 106.8 156.6 106.4 159.7 103.5C162.7 100.6 167.7 95.9 170.7 91.2C173.7 86.5 176.3 80.9 177.7 75.4C179.1 69.9 179.7 63.9 179.2 58.2C178.6 52.5 175.9 45.3 174.5 41.3C173 37.3 172.2 36.5 170.4 34.1C168.7 31.6 167.4 29.6 164.1 26.6C160.9 23.6 155 18.8 150.8 16.2C146.7 13.7 141.9 12.2 139 11.3C136.2 10.5 135.4 10.5 133.7 11ZM123 25.1C122.6 25.1 122.8 23.7 122 25.7C121.1 27.8 118.6 35.2 118.1 37.5C117.6 39.8 118.5 39.4 119 39.7C119.5 40 119.9 40.3 121.1 39.2C122.2 38.2 125.3 35.9 125.9 33.7C126.4 31.5 124.8 27.5 124.3 26C123.9 24.6 123.4 25.1 123 25.1Z' },
  balance: { w: 89.6, d: 'M70.6 0.3C72 -0.3 73.9 -0 74.9 0.3C75.9 0.5 76.2 1 76.5 1.8C76.7 2.5 76.7 3.7 76.5 4.6C76.3 5.5 76.8 5.3 75.2 7.2C73.5 9.2 68 14.4 66.6 16.4C65.3 18.3 67.2 18.7 67 19C66.8 19.2 66.6 16.9 65.3 17.9C64 19 60.3 23.2 59.3 25.3C58.2 27.4 59 29.2 59.2 30.5C59.5 31.8 60.7 32 60.7 33C60.7 33.9 59.3 34.9 59.2 36C59.1 37.1 60.4 38.9 60.2 39.6C60 40.4 58.7 40.7 58.2 40.5C57.7 40.3 57.7 38.6 57.2 38.3C56.8 38 56.8 37.5 55.6 38.7C54.5 39.8 52.8 43.2 50.3 45.3C47.8 47.4 42.1 49.5 40.8 51.3C39.4 53 42.2 53.7 42.2 55.6C42.2 57.5 40.8 61.5 40.7 62.7C40.6 64 41.1 63.4 41.7 63.3C42.2 63.2 43.5 62.2 44.1 62.1C44.7 62.1 43.5 62.7 45.3 62.9C47.1 63.2 50.9 62.9 54.9 63.8C58.8 64.8 65.5 67.8 69 68.8C72.5 69.7 74.5 69.7 76 69.5C77.5 69.3 77.6 68.4 78 67.7C78.4 67.1 77.9 66.6 78.3 65.6C78.7 64.6 79.7 62.6 80.5 61.5C81.4 60.4 82.3 59.5 83.4 58.9C84.5 58.3 86.2 57.9 87.1 57.9C88 57.9 88.2 58.3 88.6 58.9C89.1 59.5 90.1 60.2 89.7 61.6C89.4 62.9 87.6 65.7 86.5 66.9C85.4 68.2 84.6 68.5 83.3 69.1C82 69.7 79.8 70 78.8 70.4C77.8 70.8 77.7 70.9 77.5 71.5C77.3 72.1 77.7 73.2 77.5 73.9C77.4 74.7 76.7 76 76.5 76C76.3 75.9 76.1 74.2 76.2 73.5C76.3 72.7 77.1 71.9 77 71.4C77 70.9 77.1 70.6 75.9 70.4C74.8 70.2 72.9 71 70 70.3C67.1 69.6 61.9 67.2 58.7 66.2C55.4 65.3 53.1 64.9 50.8 64.5C48.4 64.2 46.1 64.1 44.6 64.2C43.1 64.2 42.2 64.5 41.7 64.9C41.2 65.2 40.6 64.7 41.6 66.3C42.6 68 44.5 71.8 47.7 74.7C50.8 77.6 58.2 81.9 60.6 83.7C63 85.5 61.6 84.8 61.9 85.3C62.1 85.9 62.8 85.6 62.1 87C61.4 88.4 61.6 89.5 57.6 93.8C53.6 98 41 105.9 38 112.6C34.9 119.3 38.9 129.7 39.3 134C39.7 138.3 40.2 137.6 40.3 138.6C40.4 139.6 40.3 139.8 39.9 140.1C39.5 140.3 38.4 141 37.8 140.2C37.1 139.3 36.6 136.2 36 134.9C35.3 133.6 34.1 133.4 34 132.3C33.9 131.1 35.2 128.9 35.5 127.8C35.7 126.7 35.9 127.3 35.5 125.8C35.1 124.2 33.4 122.1 33 118.4C32.5 114.6 33.6 108.5 32.9 103.3C32.2 98.1 30.2 90.3 28.8 87C27.3 83.8 25.2 84.8 24.1 83.7C23 82.6 23.9 79.7 22.1 80.3C20.4 80.9 15.7 85.9 13.4 87.5C11.2 89.1 10.3 89.3 8.7 89.9C7.2 90.4 5.7 90.8 4.3 90.8C2.9 90.7 1 90.4 0.4 89.5C-0.3 88.7 -0.3 86.8 0.2 85.6C0.7 84.5 2.1 83.6 3.5 82.6C4.9 81.6 4.7 81.4 8.6 79.5C12.5 77.6 23.9 72.5 26.9 71C29.8 69.4 27.7 70.7 26.4 70.2C25.1 69.7 20.4 68.6 19.1 67.9C17.8 67.2 17.4 68.2 18.4 66.1C19.3 63.9 23.1 57.6 24.9 55C26.8 52.3 28.7 51.5 29.6 50.2C30.5 48.9 30.8 47.8 30.5 47C30.2 46.2 28.8 46.1 28 45.3C27.2 44.4 26.3 42.9 25.5 42.1C24.6 41.4 23.5 41.4 22.9 40.7C22.4 40 22.6 38.6 22.1 37.6C21.5 36.7 20.1 35.7 19.8 35.1C19.5 34.5 19.7 34.5 20 34.1C20.4 33.7 20.8 33.2 21.8 33C22.8 32.8 24.7 33.3 26.2 32.9C27.7 32.5 29.8 31.3 31 30.7C32.2 30 32.5 29.1 33.2 28.9C33.9 28.6 34.8 28.8 35.3 29.1C35.8 29.3 36.2 29.9 36.3 30.4C36.5 31 36 31.4 36.2 32.2C36.4 33.1 37.4 34.5 37.4 35.3C37.4 36.2 36.4 36 36.2 37.2C36 38.5 36.5 41.3 36.2 42.7C35.9 44.1 34.6 44.9 34.4 45.7C34.1 46.5 34.4 46.9 34.5 47.3C34.7 47.7 34.3 47.9 35.3 47.9C36.4 47.9 39.6 47.6 41 47.3C42.4 47 42.6 46.9 43.9 46.1C45.1 45.3 46.8 44.2 48.5 42.5C50.3 40.8 52.9 37.6 54.4 35.7C55.9 33.9 57 33 57.6 31.3C58.1 29.6 57.4 26.9 57.7 25.6C57.9 24.3 57.8 24.8 58.9 23.4C60.1 22 63.5 18.4 64.6 17C65.6 15.7 64.8 15.7 65.2 15.4C65.5 15.1 65 16.6 66.6 15C68.2 13.3 73.4 7.4 74.9 5.4C76.4 3.5 75.7 3.9 75.7 3.3C75.6 2.6 75.6 1.8 74.8 1.4C74 1.1 72.3 0.7 70.9 1.2C69.5 1.8 67.5 3.5 66.4 4.8C65.2 6 64.5 8.3 64.1 8.6C63.7 9 63.7 7.8 64.1 6.9C64.4 6.1 65.1 4.5 66.2 3.4C67.3 2.3 69.1 0.8 70.6 0.3ZM28 59.1C27.3 59.4 25.7 60.9 25 61.9C24.3 62.9 23.6 64.1 23.7 64.8C23.8 65.6 24.9 66.2 25.8 66.5C26.7 66.9 28.6 66.9 29.3 66.9C30.1 66.9 30.1 66.8 30.3 66.5C30.5 66.2 30.9 66.4 30.6 65.2C30.4 64.1 29.2 60.8 28.8 59.8C28.3 58.7 28.6 58.7 28 59.1ZM85.8 59C84.9 59.5 83 60.4 81.7 61.8C80.5 63.3 78.9 66.6 78.4 67.8C77.9 68.9 78.5 68.5 78.8 68.7C79.1 68.9 79.7 69.1 80.4 69C81.2 68.8 82 68.6 83.2 67.7C84.3 66.9 86.4 65 87.4 63.9C88.3 62.7 88.7 61.5 88.7 60.8C88.6 60 87.6 59.5 87.2 59.2C86.7 58.9 86.7 58.6 85.8 59ZM23.7 73.3C20.4 74.9 8.7 80.8 5 82.9C1.3 85 2.2 85.1 1.5 86C0.9 86.8 1 87.6 1.3 88.1C1.5 88.7 2.3 89.2 2.9 89.4C3.6 89.6 3.7 89.9 5.3 89.4C6.9 88.8 10.1 88.1 12.8 86.2C15.5 84.4 19.6 80.3 21.7 78.3C23.7 76.2 24.6 74.9 25.2 74.1C25.7 73.2 25.2 73.5 25 73.3C24.7 73.2 27 71.7 23.7 73.3ZM41.2 82.7C38.8 82.5 39.7 82.1 39.1 84.9C38.5 87.7 37.8 95.6 37.6 99.5C37.3 103.4 37.5 106.7 37.6 108.3C37.7 109.8 37.8 108.9 38.1 108.9C38.4 108.9 38.7 108.9 39.3 108.1C39.9 107.3 40.6 105.1 41.7 104.1C42.7 103.1 44.3 103.5 45.7 102C47 100.4 48.2 97.1 49.8 94.8C51.4 92.4 54.6 89.3 55.2 87.8C55.9 86.4 56 86.9 53.6 86C51.3 85.2 43.6 82.9 41.2 82.7Z' },
};
const gym = (n, cls) => `<svg class="gym${cls ? ' ' + cls : ''}" viewBox="0 0 ${GYM[n].w} 140" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${GYM[n].d}"/></svg>`;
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

/* ---------- сезоны ---------- */
const SEASONS = {
  def: { chip: '', emo: [] },
  auto: { chip: '', emo: [] },
  zima: { chip: '❄️ Зима', emo: ['❄️', '⛄', '✨', '🤍'] },
  vesna: { chip: '🌸 Весна', emo: ['🌸', '🌷', '🦋', '🌿'] },
  leto: { chip: '☀️ Лето', emo: ['☀️', '🌊', '🍉', '🌴'] },
  osen: { chip: '🍂 Осень', emo: ['🍂', '🍁', '🌰', '🍄'] },
};
// режим оформления: сезон по текущей дате или совсем без сезона
const SEA_MODES = [['auto', null, 'Сезонное'], ['def', '🎀', 'Без сезона']];
const byDate = () => ['zima', 'zima', 'vesna', 'vesna', 'vesna', 'leto',
  'leto', 'leto', 'osen', 'osen', 'osen', 'zima'][new Date().getMonth()];
const seaBar = (cur) => '<div class="sea">' + SEA_MODES.map(([k, e, n]) =>
  `<button type="button" data-sea="${k}" class="${k === cur ? 'on' : ''}">${e || SEASONS[byDate()].emo[0]} ${T(n)}</button>`).join('') + '</div>';
const seaDecor = (key) => {
  const emo = SEASONS[key].emo;
  if (!emo.length) return '';
  const pos = [[3, 16, 24], [13, 58, 16], [6, 84, 18], [91, 12, 22], [82, 50, 15], [94, 72, 19], [24, 88, 14], [70, 90, 16]];
  return '<span class="sezd" aria-hidden="true">' + pos.map(([l, t, z], i) =>
    `<i style="left:${l}%;top:${t}%;font-size:${z}px">${emo[i % emo.length]}</i>`).join('') + '</span>';
};
