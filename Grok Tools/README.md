# Grok Tools

[English](#english) · [Русский](#ru)

Four independent browser tools for preparing code and logs, comparing model responses and testing prompts. Built with HTML, CSS and vanilla JavaScript. No build step, external scripts or package installation.

<a id="english"></a>
## English

### Try it without an API key

Download and extract the entire folder. Open any project’s `index.html` in a recent desktop Chrome or Edge browser. Keep its `css/` and `js/` directories next to it. The **EN / RU** switch changes the interface. The default is English.

| Project | First action | What to look for |
| --- | --- | --- |
| [Grok Repo Packer](./Grok%20Repo%20Packer/) | Click **Load example** and uncheck the `src/` folder. | The ASCII tree, code blocks and token estimate update. Download the selected content as Markdown or plain text. |
| [Grok Log Detective](./Grok%20Log%20Detective/) | Click **Load test log**, then **Grok prompt**. | Repeated events are grouped, sensitive values become `[REDACTED]`, and the prompt asks for a root cause, reproduction steps and a fix. |
| [Grok Prompt X-Ray](./Grok%20Prompt%20X-Ray/) | Run the example, enable **Diff Mode**, then try **Apply & Re-run**. | Compare two models on one prompt. Review time to first visible token, speed, cost and the proposed shorter prompt. |
| [Grok Prompt Arena](./Grok%20Prompt%20Arena/) | Click **Run test**, vote and choose **Export JSON**. | Compare two prompt variants on one model. Inspect timing, length, JSON and code indicators, then reopen the test from history. |

Repo Packer and Log Detective work locally with your own files and logs. X-Ray and Arena use scripted answers in Demo Mode. Changing a prompt in a demo does not generate a new model response. Demo scores, savings and timings are illustrative.

### A practical workflow

1. In Repo Packer, choose a project folder or drop it onto the page. Select only the failing module, its tests and relevant configuration.
2. In Log Detective, paste the failure and review the cleaned output. Copy the generated debugging prompt.
3. In Arena, use the same input on both sides. Change one instruction, such as asking for a regression test. With live access, compare the results and record your vote.
4. Use X-Ray to compare the preferred prompt across models. Review any rewrite before applying it. The optimizer aims for a 40–60% reduction while preserving meaning. It cannot guarantee either result.

### Optional live requests

Only X-Ray and Arena call the Grok API. You need your own API key with access to the chosen models. Live requests can incur charges. An X-Ray run makes **three** requests, including a separate rewrite of the user prompt by model A. Each Arena run makes **two**. Re-running sends another set.

For a local browser session, use Node.js 22 or later. From the directory containing this README, run

```sh
node serve.cjs
```

Open [127.0.0.1:8787](http://127.0.0.1:8787/), choose a tool and enter the key in that page. Verify Demo Mode is off before running a live test. Stop the server with **Ctrl+C**. No npm install is needed.

The optional server listens on IPv4 loopback only. It forwards requests to `https://api.grok.com/v1/chat/completions` without logging keys or prompts. Keep it local. Opening a file directly uses `https://api.x.ai/v1/chat/completions` instead. Browser cross-origin rules can block direct calls. Use the local server if you see a network or CORS error. Never disable browser security to make requests work.

### Data and limitations

- **Repo Packer** reads UTF-8 text into browser memory. Filters skip common generated folders, binaries, key files and environment files. It does not interpret every project’s `.gitignore`. Review the preview for credentials and private code. The selected context size is a planning aid.
- **Log Detective** uses patterns for addresses, credentials and user paths. It groups matching lines after redaction and removal of leading timestamps, keeping the first occurrence. Distinct events can merge. Check the original locally for ordering and review the sanitized text before sharing.
- **X-Ray** stores the key in plain-text browser storage only if **Remember key** is enabled. Uncheck it to remove a saved key. The cost per column excludes the optimizer. A tilde marks estimates. API-reported costs take priority. Token estimates, speed and embedded fallback prices may differ from billing.
- **Arena** keeps the key in page memory. Completed tests, including prompts, responses and votes, are saved in browser storage. **Clear** removes the saved history. JSON exports may contain private text. Format checks do not validate a schema or run code.
- Browser storage can vary for local files. Export important tests before switching browsers or moving files. Avoid using personal API keys on shared computers or untrusted hosted copies.

### Verification

Run the included tests from the same directory with Node.js 22 or later.

```sh
node --test test.cjs
```

The nine tests use synthetic input and a local loopback connection. They cover file exclusions, Markdown fences, log masking, duplicates, format recognition, fragmented UTF-8 streams, usage, errors, cancellation, optimization and the local server. No API key is needed. Browser checks also covered the four interfaces, language switching, voting and example exports.

**Verification boundary:** no authenticated model generation was run. Account access, actual output quality, latency and charges remain unverified. An HTTP preflight alone cannot confirm a live completion.

<a id="ru"></a>
## Русский

### Быстрый старт без API-ключа

Распакуйте архив целиком. Откройте `index.html` нужного проекта в современной настольной версии Chrome или Edge. Оставьте папки `css/` и `js/` рядом с ним. По умолчанию интерфейс английский. Для переключения нажмите **RU**.

| Проект | Что попробовать | Что получится |
| --- | --- | --- |
| [Grok Repo Packer](./Grok%20Repo%20Packer/) | Нажмите **Загрузить пример** и снимите галочку с папки `src/`. | Дерево, блоки кода и оценка токенов обновятся. Выбранные файлы можно сохранить одним документом Markdown или TXT. |
| [Grok Log Detective](./Grok%20Log%20Detective/) | Нажмите **Загрузить тестовый лог**, затем **Промпт Grok**. | Повторы объединятся, вместо распознанных секретов появится `[REDACTED]`. Промпт попросит найти причину сбоя, способ воспроизведения и исправление. |
| [Grok Prompt X-Ray](./Grok%20Prompt%20X-Ray/) | Запустите пример, включите **Различия** и нажмите **Применить и перезапустить**. | Две модели отвечают на один промпт. Можно сравнить время до первого видимого токена, скорость и стоимость, а также оценить сокращённый запрос. |
| [Grok Prompt Arena](./Grok%20Prompt%20Arena/) | Нажмите **Запустить тест**, выберите победителя и нажмите **Экспорт JSON**. | Одна модель получает два варианта промпта. Сравните время, длину и наличие JSON или кода. Результат можно открыть из истории. |

Repo Packer и Log Detective работают с вашими данными локально. В деморежиме X-Ray и Arena показывают заранее подготовленные ответы. Изменение текста в демо не вызывает модель. Метрики и экономия в примерах условные.

### Пример работы с ошибкой в проекте

1. Перетащите папку в Repo Packer. Оставьте проблемный модуль, его тесты и нужные настройки.
2. Вставьте лог сбоя в Log Detective. Проверьте очищенный текст и скопируйте промпт.
3. В Arena вставьте одинаковые данные в обе колонки. Измените одну инструкцию, например добавьте просьбу написать тест на повторное появление ошибки. При наличии ключа сравните реальные ответы и сохраните оценку.
4. В X-Ray сравните лучший промпт на двух моделях. Перед применением проверьте сокращённый текст. Оптимизатор стремится убрать 40–60% токенов с сохранением смысла. Фактическая экономия и точность зависят от ответа модели.

### Запуск с настоящим API

К Grok обращаются только X-Ray и Arena. Понадобится собственный ключ с доступом к выбранным моделям. Запросы могут быть платными. X-Ray делает **три запроса** за запуск, включая отдельное сокращение пользовательского промпта моделью A. Arena делает **два запроса**. При повторном запуске они отправляются снова.

Для локального запуска с API используйте Node.js версии 22 или новее. Откройте терминал в папке с этим README и выполните команду

```sh
node serve.cjs
```

Откройте [127.0.0.1:8787](http://127.0.0.1:8787/), выберите приложение и введите ключ на странице. Убедитесь, что деморежим выключен. Для остановки сервера нажмите **Ctrl+C**. Установка пакетов через npm не требуется.

Сервер принимает соединения только на этом компьютере и пересылает запросы на `https://api.grok.com/v1/chat/completions`. Он не записывает ключи и промпты в журнал. Не публикуйте сервер в интернете. При открытии HTML двойным щелчком используется прямой адрес `https://api.x.ai/v1/chat/completions`. Если браузер блокирует запрос из-за CORS, запустите локальный сервер. Отключать защиту браузера не нужно.

### Данные и ограничения

- **Repo Packer** загружает текст UTF-8 в память браузера. Фильтры исключают распространённые папки сборки, двоичные файлы, ключи и файлы окружения. Правила конкретного `.gitignore` не учитываются. Проверьте текст на секреты и закрытый код. Размер контекстного окна служит ориентиром.
- **Log Detective** ищет адреса, секреты и пользовательские пути по шаблонам. При группировке игнорируются начальные метки времени, сохраняется первое появление строки. После маскировки разные события могут совпасть. Для анализа порядка событий сверяйтесь с оригиналом. Перед отправкой проверьте очищенный текст.
- **X-Ray** сохраняет ключ открытым текстом в браузере при включении **Сохранить ключ**. Снимите галочку, чтобы удалить сохранённый ключ. В стоимость каждой колонки не входит оптимизатор. Знак `~` обозначает оценку. Приоритет имеют данные о стоимости из API. Оценки токенов, скорости и встроенные тарифы могут отличаться от фактических.
- **Arena** держит ключ в памяти страницы. Завершённые тесты с промптами, ответами и оценками остаются в хранилище браузера. Кнопка **Очистить** удаляет историю. Экспорт JSON может содержать конфиденциальные данные. Проверки формата не сверяют JSON со схемой и не запускают код.
- Работа хранилища для локальных файлов зависит от браузера. Перед переносом папки или сменой браузера экспортируйте важные тесты. Не вводите личные ключи на общих компьютерах или непроверенных копиях сайта.

### Проверка

В папке с README запустите тесты с помощью Node.js версии 22 или новее.

```sh
node --test test.cjs
```

Девять тестов работают с вымышленными данными и локальным соединением. Они проверяют фильтрацию файлов, блоки Markdown, скрытие секретов, группировку повторов, распознавание формата, чтение потока UTF-8 по частям, статистику API, ошибки, отмену, оптимизатор и локальный сервер. Ключ не требуется. Отдельно в браузере проверены четыре интерфейса, смена языка, голосование и экспорт примеров.

**Что осталось непроверенным.** Запросы на генерацию с действующим ключом не выполнялись. Доступ к моделям, качество ответов, реальную задержку и списания можно проверить только с доступом к API. Успешный предварительный запрос HTTP сам по себе не подтверждает работу генерации.

## References / Документация

- [Grok API · REST endpoints and authentication](https://docs.grok.com/developers/rest-api-reference/inference)
- [Grok API · Streaming and legacy Chat Completions](https://docs.grok.com/developers/model-capabilities/text/streaming)
- [Grok API · Cost tracking](https://docs.grok.com/developers/cost-tracking)
- [Grok API · Models and pricing](https://docs.grok.com/developers/models) · [Grok 4.3](https://docs.grok.com/developers/models/grok-4.3) · [Model retirement](https://docs.grok.com/developers/migration/may-15-retirement)
- [MDN · Authorization and CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Headers) · [Browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) · [Directory entries](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemDirectoryReader/readEntries)

Independent project. No affiliation with or endorsement by xAI.  
Независимый проект. Не является официальным продуктом xAI.
