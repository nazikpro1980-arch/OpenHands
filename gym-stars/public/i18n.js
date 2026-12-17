'use strict';
/* Переводы. Ключ — русский текст; {x} — подстановка. Русский возвращается как есть. */
const LANGS = { ru: { name: 'RU', loc: 'ru-RU' }, en: { name: 'EN', loc: 'en-GB' }, de: { name: 'DE', loc: 'de-DE' } };
const DICT = [
 ['Фото и данные','Photos and data','Fotos und Daten'],
 ['Нет согласия на фото','Photos not authorised','Keine Fotoeinwilligung'],
 ['Фото доступны после согласия родителя','Photos require guardian consent','Fotos erst nach Einwilligung der Eltern'],
 ['Политика данных','Privacy','Datenschutz'],
  ['Звезда тренировки','Star of the session','Star des Trainings'],
  ['Точность','Precision','Präzision'],
  ['Артистизм','Artistry','Ausdruck'],
  ['Красивый прыжок','Beautiful leap','Schöner Sprung'],
  ['Мой аккаунт','My account','Mein Konto'],
  ['Внимание','Focus','Aufmerksamkeit'],
  ['Носочки','Pointed toes','Fußspitzen'],
  ['Дневник тренировок','Training diary','Trainingstagebuch'],
  ['Группа','Group','Gruppe'],
  ['Общий чат','Shared chat','Gemeinsamer Chat'],
  ['Нет доступных диалогов','No conversations available','Keine verfügbaren Chats'],
  ['Главный тренер ещё не назначил вам группу.','Your head coach has not assigned a group yet.','Die Haupttrainerin hat dir noch keine Gruppe zugeteilt.'],
  ['Ожидает активации','Awaiting activation','Aktivierung ausstehend'],
  ['Аккаунт активен','Active account','Konto aktiv'],
  ['Пригласить тренера','Invite a coach','Trainer einladen'],
  ['Пригласить родителя','Invite a parent','Elternteil einladen'],
  ['Родитель задаст пароль по одноразовой ссылке.','The parent sets a password via a one-time link.','Der Elternteil legt das Passwort über einen Einmallink fest.'],
  ['Новая ссылка','New link','Neuer Link'],
  ['Сбросить пароль','Reset password','Passwort zurücksetzen'],
  ['Настройте первый аккаунт клуба.','Set up the first club account.','Erstelle das erste Vereinskonto.'],
  ['Группы, оценки и сообщения родителей','Groups, ratings and messages from parents','Gruppen, Bewertungen und Elternnachrichten'],
  ['Оценки, фото и сообщения от тренера','Ratings, photos and messages from your coach','Bewertungen, Fotos und Nachrichten vom Trainer'],
  ['Забыли пароль?','Forgot password?','Passwort vergessen?'],
  ['Показать пароль','Show password','Passwort anzeigen'],
  ['Скрыть пароль','Hide password','Passwort ausblenden'],
  ['Создайте пароль','Set your password','Passwort festlegen'],
  ['Введите логин','Enter your username','Benutzernamen eingeben'],
  ['Не менее {n} символов','At least {n} characters','Mindestens {n} Zeichen'],
  ['Введите пароль','Enter your password','Passwort eingeben'],
  ['Код установки','Setup code','Einrichtungscode'],
  ['Из настроек сервера','From your server settings','Aus den Servereinstellungen'],
  ['Попросите главного тренера прислать новую ссылку. По ней вы сможете задать пароль.','Ask your head coach for a new link to set your password.','Bitte die Haupttrainerin um einen neuen Link zum Zurücksetzen des Passworts.'],
  ['или','or','oder'],
  ['Вернуться ко входу','Back to sign-in','Zurück zur Anmeldung'],
  ['Я прочитал(а) политику данных и согласен(на) на обработку данных в дневнике','I have read the privacy notice and agree to my data being processed in the diary','Ich habe die Datenschutzhinweise gelesen und bin mit der Verarbeitung meiner Daten im Tagebuch einverstanden'],
  ['Подтвердите согласие с политикой данных','Please confirm the privacy notice','Bitte bestätigen Sie die Datenschutzhinweise'],
  ['Сначала создайте группу.','Create a group first.','Erstelle zuerst eine Gruppe.'],
  ['Текущий пароль и прежняя ссылка перестанут действовать. Все сеансы завершатся.','The current password and previous link will expire. All devices will be signed out.','Das bisherige Passwort und der alte Link werden ungültig. Alle Sitzungen werden beendet.'],
  ['Аккаунт и доступ к переписке будут удалены. Записи в дневнике останутся.','This removes the account and chat access. Diary entries will remain.','Das Konto und der Chat-Zugang werden entfernt. Die Tagebucheinträge bleiben erhalten.'],
  ['Приглашение','Invitation','Einladung'],
  ['Ссылка на приглашение','Invitation link','Einladungslink'],
  ['Передайте ссылку лично. Она сработает один раз до {date}.','Share this link privately. It can be used once until {date}.','Gib diesen Link persönlich weiter. Er ist einmalig bis {date} gültig.'],
  ['Скопировать ссылку','Copy link','Link kopieren'],
  ['Скопируйте выделенный текст','Copy the selected text','Markierten Text kopieren'],
  ['Выберите другой пароль','Choose a different password','Wähle ein anderes Passwort'],
  ['Ссылка недействительна или устарела','This link is invalid or has expired','Dieser Link ist ungültig oder abgelaufen'],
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
  ['Убрать все звёзды', 'Remove all stars', 'Alle Sterne entfernen'],
  ['Звёзды убраны', 'Stars removed', 'Sterne entfernt'],
  ['без звёзд', 'no stars', 'ohne Sterne'],
  ['Журнал действий', 'Activity log', 'Aktivitätsprotokoll'],
  ['Видно только главному тренеру. Изменить или удалить записи нельзя.', 'Only the head coach can see this. Entries cannot be changed or deleted.', 'Nur für die Cheftrainerin sichtbar. Einträge können nicht geändert oder gelöscht werden.'],
  ['Показать ещё', 'Show more', 'Mehr anzeigen'],
  ['Записей пока нет', 'No entries yet', 'Noch keine Einträge'],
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
  ['Сменить пароль', 'Change password', 'Passwort ändern'],
  ['Удалить доступ', 'Delete access', 'Zugang löschen'],
  ['Логин', 'Login', 'Login'],
  ['Пароль (от {n} символов)', 'Password ({n}+ characters)', 'Passwort (ab {n} Zeichen)'],
  ['Создать доступ', 'Create access', 'Zugang erstellen'],
  ['Данные ещё не сохранены, попробуй позже', 'Data not saved yet, try again later', 'Daten noch nicht gespeichert, versuche es später'],
  ['Доступ удалён', 'Access deleted', 'Zugang gelöscht'],
  ['Пароль — минимум {n} символов', 'Password: at least {n} characters', 'Passwort: mindestens {n} Zeichen'],
  ['Пароль изменён', 'Password changed', 'Passwort geändert'],
  // вход
  ['Художественная гимнастика', 'Rhythmic gymnastics', 'Rhythmische Sportgymnastik'],
  ['Создайте аккаунт тренера', 'Create the coach account', 'Trainerkonto erstellen'],
  ['Вход', 'Sign in', 'Anmelden'],
  ['Пароль', 'Password', 'Passwort'],
  ['Повторите пароль', 'Repeat password', 'Passwort wiederholen'],
  ['Код установки (из настроек сервера)', 'Setup code (from server settings)', 'Einrichtungscode (aus den Servereinstellungen)'],
  ['Создать и войти', 'Create and sign in', 'Erstellen und anmelden'],
  ['Войти', 'Sign in', 'Anmelden'],
  ['Выбери тренера', 'Choose a coach', 'Wähle eine Trainerin'],
  ['Тренер {c}', 'Coach {c}', 'Trainer {c}'],
  ['Тренер', 'Coach', 'Trainer'],
  ['Вход для родителей', 'Parent sign-in', 'Login für Eltern'],
  ['Вход для тренера', 'Coach sign-in', 'Login für Trainer'],
  ['Я тренер', 'I am a coach', 'Ich bin Trainer'],
  ['Я родитель', 'I am a parent', 'Ich bin ein Elternteil'],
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
  ['Тренер удалён', 'Coach deleted', 'Trainer gelöscht'],
  ['Удалить', 'Delete', 'Löschen'],
  ['нет доступа', 'no access', 'kein Zugang'],
  ['Копировать', 'Copy', 'Kopieren'],
  ['Новый пароль', 'New password', 'Neues Passwort'],
  ['Детей пока нет', 'No children yet', 'Noch keine Kinder'],
  ['Сменить мой пароль', 'Change my password', 'Mein Passwort ändern'],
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
  ['Новый пароль (от 10 символов)', 'New password (10+ characters)', 'Neues Passwort (ab 10 Zeichen)'],
  ['Сменить', 'Change', 'Ändern'],
  ['Выйти из аккаунта?', 'Log out of the account?', 'Vom Konto abmelden?'],
  ['Да, выйти', 'Yes, log out', 'Ja, abmelden'],
  ['Остаться', 'Stay', 'Bleiben'],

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
const tr = (ru,en,de) => ({ru,en,de})[lang];
const legalText = () => ({
 privacy:tr(
 `<p>Клуб получает от семьи и тренеров имя ребёнка, группу, логин и, если нужны, дату рождения, имя и телефон родителя. Тренеры отмечают посещения, оценки и наклейки. Рейтинг за месяц видят тренеры. Автоматических решений о допуске к занятиям нет.</p>
 <p>Родителю доступен дневник своего ребёнка, тренерам группы и главному тренеру — карточка и история занятий. Переписка хранится на сервере и разделена по собеседникам. Хостинг обрабатывает запросы и IP-адреса. Для защиты входа сервер ограничивает число попыток.</p>
 <p>Записи и сообщения остаются в базе до удаления карточки клубом. Закрытие доступа само по себе их не стирает. Фото добровольны (ст. 6(1)(a) GDPR). Отзыв в разделе «Фото и данные» не влияет на прошлую законную обработку.</p>
 <p>Можно запросить доступ, исправление, удаление, ограничение, а в применимых случаях перенос данных и возражение против обработки. Напишите оператору или обратитесь к главному тренеру. Вы вправе пожаловаться в надзорный орган по защите данных.</p>
 <p>Основания: ведение дневника занятий клуба (ст. 6(1)(b) и (f) GDPR), фото — по согласию (ст. 6(1)(a)). При активации доступа сохраняются время и редакция принятой политики (privacy-1).</p>
 <p>Журнал безопасности: сервер записывает действия в аккаунтах (вход, изменения в дневнике, выдача доступов) с логином, временем и IP-адресом. Цель — защита от взлома и восстановление данных (ст. 6(1)(f) GDPR). Журнал видит только главный тренер, записи хранятся 12 месяцев и затем удаляются.</p>
 <p>Хостинг: Render (сервер приложения, регион Франкфурт) и Neon (база PostgreSQL, AWS Франкфурт). Оба провайдера — компании из США и обрабатывают данные по договору обработки (ст. 28 GDPR). Возможная передача в США — на основании стандартных договорных условий ЕС или EU-US Data Privacy Framework.</p>`,
 `<p>Families and coaches provide the child’s name, group, login and, if needed, birthday, parent name and phone. Coaches record attendance, scores and stickers. Coaches see monthly rankings. No automated admission decisions are made.</p>
 <p>Parents see their own child’s diary. Group coaches and the head coach see the profile and training history. Chats are stored on the server in separate conversations. The host processes requests and IP addresses. The server limits login attempts.</p>
 <p>Entries and messages remain until the club deletes the child’s profile. Removing access alone does not erase them. Photos are optional (GDPR Art. 6(1)(a)). Withdrawal under “Photos and data” does not affect prior lawful processing.</p>
 <p>Contact the operator or head coach for access, correction, erasure, restriction and, where applicable, portability or objection. You may complain to a data protection authority.</p>
 <p>Legal bases: running the club’s training diary (GDPR Art. 6(1)(b) and (f)); photos based on consent (Art. 6(1)(a)). When access is activated, the time and the accepted notice version (privacy-1) are stored.</p>
 <p>Security log: the server records account actions (sign-in, diary changes, access management) with login, time and IP address, to protect against attacks and to restore data (GDPR Art. 6(1)(f)). Only the head coach can see the log; entries are kept for 12 months and then deleted.</p>
 <p>Hosting: Render (application server, Frankfurt region) and Neon (PostgreSQL database, AWS Frankfurt). Both are US companies processing data under a data processing agreement (GDPR Art. 28). Any transfer to the US relies on EU Standard Contractual Clauses or the EU-US Data Privacy Framework.</p>`,
 `<p>Familien und Trainer teilen dem Verein Name des Kindes, Gruppe, Login und bei Bedarf Geburtsdatum, Elternname und Telefonnummer mit. Trainer erfassen Teilnahme, Bewertungen und Sticker und sehen die Monatsrangliste. Über die Teilnahme wird nicht automatisiert entschieden.</p>
 <p>Eltern sehen das Tagebuch ihres eigenen Kindes. Gruppen- und Haupttrainer sehen Profil und Trainingsverlauf. Chats werden nach Gesprächspartner getrennt auf dem Server gespeichert. Der Hoster verarbeitet Anfragen und IP-Adressen. Der Server begrenzt Anmeldeversuche.</p>
 <p>Einträge und Nachrichten bleiben bis zur Löschung des Kinderprofils durch den Verein gespeichert. Ein Zugangsentzug allein löscht sie nicht. Fotos sind freiwillig (Art. 6 Abs. 1 lit. a DSGVO). Ein Widerruf unter „Fotos und Daten“ berührt die Rechtmäßigkeit der bisherigen Verarbeitung nicht.</p>
 <p>Für Auskunft, Berichtigung, Löschung, Einschränkung sowie ggf. Datenübertragbarkeit und Widerspruch wenden Sie sich an den Verantwortlichen oder die Trainingsleitung. Sie können sich bei einer Datenschutzaufsichtsbehörde beschweren.</p>
 <p>Rechtsgrundlagen: Führung des Trainingstagebuchs des Vereins (Art. 6 Abs. 1 lit. b und f DSGVO), Fotos auf Grundlage einer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Bei der Aktivierung des Zugangs werden Zeitpunkt und Version der akzeptierten Hinweise (privacy-1) gespeichert.</p>
 <p>Sicherheitsprotokoll: Der Server protokolliert Kontoaktionen (Anmeldung, Änderungen im Tagebuch, Zugangsverwaltung) mit Login, Zeitpunkt und IP-Adresse – zum Schutz vor Angriffen und zur Wiederherstellung von Daten (Art. 6 Abs. 1 lit. f DSGVO). Nur die Cheftrainerin sieht das Protokoll; Einträge werden nach 12 Monaten gelöscht.</p>
 <p>Hosting: Render (Anwendungsserver, Region Frankfurt) und Neon (PostgreSQL-Datenbank, AWS Frankfurt). Beide Anbieter sind US-Unternehmen und verarbeiten Daten im Auftrag (Art. 28 DSGVO). Eine etwaige Übermittlung in die USA erfolgt auf Grundlage der EU-Standardvertragsklauseln oder des EU-US Data Privacy Framework.</p>`),
 terms:tr(
 'Дневник для совершеннолетних тренеров и законных представителей. Не передавайте пароли и приглашения. Размещайте только разрешённые фото одного ребёнка. Не пересылайте чужие данные, не указывайте диагнозы в чате и комментариях. Звёзды помогают следить за прогрессом. Для исправления оценок напишите тренеру. В приложении нет продаж и платных подписок. Условия оплаты занятий уточняйте в клубе. © 2026 RSG Star System. Дизайн, иллюстрации и тексты принадлежат автору, копирование без разрешения запрещено. Шрифты Nunito и Cormorant Garamond — по лицензии SIL Open Font License 1.1.',
 'For adult coaches and legal guardians. Keep passwords and invitations private. Only upload authorised photos of the individual child. Do not share others’ data or post medical information in chats or notes. Stars track progress. Ask the coach to correct scores. No sales or paid subscriptions in the app. Contact the club about training fees. © 2026 RSG Star System. Design, illustrations and texts belong to the author; copying without permission is prohibited. Fonts Nunito and Cormorant Garamond are used under the SIL Open Font License 1.1.',
 'Für volljährige Trainer und Sorgeberechtigte. Passwörter und Einladungen vertraulich behandeln. Nur erlaubte Einzelbilder des Kindes hochladen. Keine fremden Daten weitergeben oder Diagnosen in Chats oder Kommentaren nennen. Sterne zeigen Fortschritte. Korrekturen beim Trainer anfragen. Keine Verkäufe oder kostenpflichtigen Abos in der App. Fragen zu Trainingsgebühren beantwortet der Verein. © 2026 RSG Star System. Design, Illustrationen und Texte sind urheberrechtlich geschützt; eine Vervielfältigung ohne Erlaubnis ist untersagt. Die Schriften Nunito und Cormorant Garamond stehen unter der SIL Open Font License 1.1.'),
 cookies:tr(
 'Cookie __Host-sid нужен для входа и действует до выхода или до 30 дней. Публичные файлы приложения кешируются для повторной загрузки. Фото и ответы API в этот кеш не попадают. Рекламы и аналитики в приложении нет. Можно отдельно запомнить язык и оформление на этом устройстве до отключения настройки.',
 'The __Host-sid cookie keeps you signed in until logout or up to 30 days. Public app files are cached for reuse. Photos and API responses are excluded. The app has no ads or analytics. Optionally remember language and theme on this device until switched off.',
 'Das Cookie __Host-sid ermöglicht die Anmeldung bis zum Abmelden oder für höchstens 30 Tage. Der App-Cache enthält öffentliche Dateien, keine Fotos oder API-Antworten. Die App verwendet keine Werbung oder Analyse. Sprache und Design können auf Wunsch bis zum Abschalten dieser Option auf diesem Gerät gespeichert werden.'),
 photos:tr(
 'Как законный представитель я разрешаю тренерам хранить фото ребёнка в профиле и записях тренировок для обсуждения прогресса. Их видим я, тренеры группы и главный тренер. Разрешение откроет и ранее сохранённые снимки. Можно пользоваться дневником без фото. Отзыв удалит все фото ребёнка из рабочей базы. Скачанные копии останутся у получателей.',
 'As legal guardian I allow coaches to store profile and training photos for discussing progress. I, group coaches and the head coach can view them, including existing photos. The diary works without photos. Withdrawal deletes all photos from the active database. Downloaded copies remain with recipients.',
 'Als sorgeberechtigte Person erlaube ich die Speicherung von Profil- und Trainingsfotos zur Besprechung der Fortschritte. Ich, Gruppentrainer und Trainingsleitung sehen auch bereits gespeicherte Bilder. Das Tagebuch funktioniert ohne Fotos. Ein Widerruf löscht alle Fotos aus der aktiven Datenbank. Heruntergeladene Kopien bleiben bei den Empfängern.'),
 imprint:''
});

const ICONS = {
  person:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21v-1a7.5 6 0 0115 0v1"/>',
  lock:'<rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M7.5 10V7a4.5 4.5 0 019 0v3M12 14.5v2"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  eye:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff:'<path d="M3 3l18 18M9 5Q17 3 22 12l-3 4m-3 2Q8 22 2 12l3-4"/>',
  arrow:'<path d="M3 12h17M14 5l7 7-7 7"/>',
  medal:'<circle cx="12" cy="15" r="6.5"/><path d="M8 9L4 2h5l4 6M16 9l4-7h-5l-3 5M12 12.5v5M9.5 15h5"/>',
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
const gym = (n, cls='') => `<span aria-hidden="true" class="gym ${n} ${cls}"></span>`;
const ic = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

const I18N = { ru: new Map(), en: new Map(), de: new Map(), back: new Map() };
for (const [ru, en, de] of DICT) {
  I18N.en.set(ru, en); I18N.de.set(ru, de);
  I18N.back.set(en, ru); I18N.back.set(de, ru);
}
let lang = (() => {
  try { if (localStorage.getItem('gym-prefs') === 'yes') { const s = localStorage.getItem('gym-lang'); if (LANGS[s]) return s; } } catch { /* без хранилища */ }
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
