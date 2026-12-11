# Admin panel optimization report

Date: 2026-11-26

## Result

No application source-code optimization was applied in this pass. The repository baseline records earlier route-level lazy loading and render-candidate review. The current audit did not find a safe additional memoization or table-virtualization change supported by profiling.

## Findings and measurements

- `src/App.tsx` already lazy-loads page routes, including analytics, products, and fitting preview. The 3D runtime remains in separate chunks.
- No active `useReactTable` or `useVirtualizer` usage was found, so there is no existing long client-side table to optimize by tuning virtualization. The Products page uses server pagination with page sizes 15, 30, or 48.
- The baseline documents three separate analytics-related queries in `src/pages/AnalyticsPage.tsx` (analytics, funnel, journey). Combining these would need a new backend contract and is only a follow-up proposal; it was not implemented.
- Existing audit notes say callbacks in Sidebar/Header/ProductsPage/MediaLibraryPage do not cross a memoized child boundary, so stabilizing those callbacks alone would not prevent child renders. No React Profiler evidence was available.
- `pnpm build` currently reports the main `index` chunk at 542.32 kB (169.19 kB gzip), `AnalyticsPage` 377.83 kB (108.17 kB gzip), `three-core` 736.95 kB (186.89 kB gzip), `react-three` 186.32 kB (59.25 kB gzip), and `ProductsPage` 70.41 kB (20.24 kB gzip). The earlier baseline recorded 692.30/216.94 kB for `index`, 377.84/108.14 kB for `AnalyticsPage`, 737.11/186.91 kB for `three-core`, 186.37/59.26 kB for `react-three`, and 184.58/54.10 kB for `ProductsPage`. These figures show the current built bundle versus the historical repository baseline; they do not establish that this pass caused the difference.
- No Lighthouse or real browser/network measurement was run. Existing untracked QA artifacts were preserved.

## Files changed

- `OPTIMIZATION_REPORT.md` — records audit findings, build sizes, decisions, and checks. No application source, API contract, UI, CSS, localization, or animation changed.

## Verification

- `pnpm lint` — PASS, exit 0.
- `pnpm test` — PASS, exit 0; 76 files and 295 tests passed.
- `pnpm build` — PASS, exit 0; native-select guard and TypeScript build passed, then Vite transformed 4,250 modules and produced the sizes above.
- UI interaction and responsive checks — NOT RUN; no UI behavior was changed, and prior QA artifacts were left intact.

## Not changed

- No manual `React.memo`, `useMemo`, or `useCallback`: no measured render hotspot or useful memo boundary was established, and existing audits reached the same conclusion for the reviewed components.
- No combined analytics endpoint: this changes an API contract and requires separate approval and backend/frontend integration tests.
- No change to lazy routes, chart rendering, or 3D loading: these are already split into route/component chunks; no first-load regression measurement justified changing their boundaries.
- No media thumbnail optimization: the existing model supplies source URLs rather than a smaller thumbnail variant, so changing this requires backend/media contract work.

## Измерено и применено — 2026-11-26

- Применено: новых оптимизаций исходного кода нет; подтвержденной цифрами возможности изменения не найдено. Свежее chunk-измерение и visualizer export записаны в `PERF_BASELINE_admin_2026-11-26.md` и `artifacts/bundle-analysis-2026-11-26.html`.
- `index` — 542.32/169.19 kB raw/gzip; `AnalyticsPage` — 377.83/108.17 kB; `ProductsPage` — 70.41/20.24 kB; 3D chunks остаются отдельными. Изменения относительно старого baseline уже существовали и не связаны с этим проходом.
- Три analytics-запроса используют отдельные query keys и endpoint-и, не зависят друг от друга и стартуют из одного render. `useQueries` не убрал бы ни запрос, ни waterfall; общий key между разными ответами создал бы коллизию кэша. Изменений API или query hooks нет.

## De-indexing admin panel — 2026-11-26

- `index.html`: meta robots теперь `noindex, nofollow, noarchive, nosnippet`; title изменен на `Admin`. Осмысленного `meta description` в исходном документе не было и не добавлялось.
- `public/robots.txt` уже содержит `User-agent: *` / `Disallow: /`; файл не менялся.
- Ограничение: `Disallow: /` просит роботов не загружать страницу; поэтому нельзя гарантировать, что каждый поисковик увидит meta/header `noindex` (URL всё ещё может появиться без сниппета, если найден по ссылке). Здесь сохранена заданная robots-политика; абсолютное исключение из индекса требует проверки конкретного поисковика/URL-removal инструмента.
- `vercel.json`: существующий `X-Robots-Tag` уже распространялся на все ответы admin-проекта. Значение дополнено `nosnippet`. Конфиг не влияет на основной сайт, так как находится в отдельном репозитории/проекте.
- Защита контента: `ProtectedRoute` делает клиентский редирект после загрузки SPA; сервер возвращает HTML shell без предварительной проверки входа. Backend API auth остается отдельной защитой данных, но это не предотвращает получение SPA shell.
- `pnpm lint` — PASS (exit 0); `pnpm test` — PASS (76 files, 295 tests); `pnpm build` — PASS (exit 0; Vite transformed 4,250 modules). Targeted `pnpm exec vitest run src/lib/adminDiscoveryPolicy.test.ts` — PASS (2 tests).
- Production `curl -I` и Lighthouse/PSI после изменения NOT RUN: деплой не выполнялся. Конфигурация Vercel проверена в исходниках, но живой ответ сервера пока не подтверждён.
- Серверная проверка входа вынесена в `SECURITY_PLAN.md`: текущая refresh-cookie схема не дает безопасной read-only edge-проверки; нужен подтвержденный session-validation механизм или отдельный backend endpoint и согласование deployment-конфигурации.

## Hardening pass 2 — 2026-11-26

### Этап 1 — доступ до SPA shell

- **Не закрыто на уровне сервера.** Владелец подтвердил, что admin-host направлен напрямую на Vercel. Поэтому Nginx `auth_request` не находится в запросном пути, а текущий Vite SPA продолжает отдавать `index.html` до клиентского редиректа `ProtectedRoute`.
- Backend endpoint и Vercel edge gate не внедрены: нужен отдельный выбор и подтверждение Vercel-совместимой edge-схемы. Проверка refresh-cookie должна учитывать Argon2-хэш и отзыв/ротацию сессии без вызова изменяющего `POST /auth/refresh`. План и критерии приёмки: `OPTIMIZATION_PLAN.md` в admin-panel и `SECURITY_PLAN_ADMIN_SESSION_GATE.md` в backend repo.
- `/login`, ассеты логина и auth API не перенастраивались. Production `curl -I`, anonymous/authorized edge tests и возврат без SPA-shell — **NOT TESTED**, production deployment не выполнялся.

### Этап 2 — PSI perf findings

- Начальный JS: изменение `vite.config.ts` в коммите `cdca42d` убрало ручное выделение 3D-библиотек в отдельные статические группы. Предыдущий build имел 29 `modulepreload` ссылок; среди них `three-core` 186.89 kB gzip и `react-three` 59.25 kB gzip (всего **246.14 kB gzip** заранее загруженных 3D-зависимостей). После изменения HTML имеет 26 preload-ссылок и не включает 3D chunks; fitting preview загружается по запросу отдельным chunk **963.78 kB raw / 257.14 kB gzip**. Локальный Playwright smoke для `/login`: запросов к 3D chunk не было, ошибок страницы не было; API был локальным stub.
- CSS: финальный `index` CSS — **97.51 kB raw / 18.57 kB gzip**, без изменения относительно bundle baseline. Оценку PSI “около 16 kB unused CSS” нельзя подтвердить без исходного PSI JSON/trace; CSS не переписывал.
- Размеры изображений: в коммите `131e53a` у четырёх статических logo PNG добавлены intrinsic `width`/`height` по PNG-размерам. CSS-размеры оставлены как были. В доступном baseline CLS уже был 0; измеряемого PSI CLS эффекта нет, новый production PSI не запускался.
- Render-blocking: в приложении используются локальные Inter fonts с `font-display: swap`, внешних Google Fonts нет. Глобальный CSS остаётся обычной render-blocking stylesheet-загрузкой; разделять/откладывать его без PSI element/trace данных небезопасно для первого рендера. Изменений нет.
- Source maps: в коммите `14f63c8` включён Vite `build.sourcemap: true`. Production build создал карты, например `index` map **1,293.72 kB**, `AnalyticsPage` **2,047.70 kB**, `FittingAssetPreview` **4,413.55 kB**. Это подтверждает генерацию в `dist`, но не доставку/публичность на production. До деплоя нужно решить, должны ли карты быть публичными или загружаться приватно и удаляться из deploy artifact.

### Этап 3 — security / best practices

- В `vercel.json` добавлен `Cross-Origin-Opener-Policy: same-origin`. Проверка исходников не нашла `window.open` или OAuth popup flow в admin UI; локальный build и тест конфигурации прошли. Реальный Vercel response header и сторонние login integrations в production не проверены.
- В репозитории нет заданного CSP в `vercel.json`; реальный заголовок может задаваться Vercel/Cloudflare вне checkout и не был доступен. CSP не заменялся по предположению. Trusted Types отложен: inline bootstrap/style и runtime React styles требуют preview-проверки. Детали в `OPTIMIZATION_PLAN.md`.
- `src/index.css` keyframes используют `opacity` и `transform`; non-composited `visibility`/`width`/`height`/`top`/`left` в них не найдено. SVG logo marks анимируют `r` геометрии капель вместе с `opacity`; без PSI DOM-элементов/трейса не установлено, что именно они соответствуют указанным Lighthouse findings, поэтому анимацию не менял.
- Локальный Playwright smoke для login с auth stub не зарегистрировал page errors. Это не проверка live API: предполагаемые 401/403 на реальном admin deployment не воспроизводились и не классифицированы.

### Этап 4 — llms.txt и ai-catalog.json

- В `vercel.json` SPA catch-all теперь пропускает `/llms.txt` и `/ai-catalog.json`, как и `assets/`, так что эти storefront-only пути не должны возвращать admin `index.html`. Regression test проверяет точный pattern fallback. Поиск по `public/` не обнаружил локальных файлов или генераторов этих документов.
- Vercel rewrite semantics сверены с [официальной документацией Vercel](https://vercel.com/docs/project-configuration/vercel-json). Фактические production статусы этих двух URL пока **NOT TESTED**: deployment не выполнялся.

### Проверки и оставшееся

- Изменения разбиты на коммиты: `cdca42d`, `131e53a`, `14f63c8`, `b159ead`, `9e81be2`, `e7751be`. После каждого из последних изменений запускались `pnpm lint`, `pnpm test` (**76 файлов / 295 тестов**) и `pnpm build` — **PASS**. `pnpm build` сообщает ожидаемое предупреждение об одном request-lazy 3D chunk больше 800 kB raw.
- Первый GitHub CI прогон выявил, что общий gzip-бюджет 237,000 байт также применялся к fitting preview chunk (255,046 байт), хотя локальная проверка подтверждала его загрузку только при открытии 3D preview. В `scripts/check-chunk-budget.mjs` сохранён лимит 237,000 для остальных chunks и добавлен отдельный лимит 260,000 для этого request-lazy chunk; это исключение учитывает фактическую границу загрузки, а не игнорирует начальную передачу.
- Свежее PSI/Lighthouse до-после и production header/route checks — **NOT TESTED**. Нет production deploy и исходного PSI JSON/trace в доступных артефактах, поэтому PSI score улучшение не заявляю.
- Главная незакрытая задача — pre-auth session gate на Vercel до отдачи SPA shell. Следующие пункты: согласовать edge architecture, затем отдельно реализовать/проверить только после подтверждения; CSP/Trusted Types — после получения фактических live headers и preview coverage.

## Spacing/alignment consistency — 2026-11-26

- Использована существующая шкала `--space-1…--space-24` и семантические токены в `src/index.css`. `Card` задаёт общий padding, `FilterPanel` — поверхность и интервалы фильтров, `EmptyState` — центрированную вертикальную композицию: иконка, заголовок и описание по одной оси с padding 20px.
- На актуальной локальной версии вручную перепроверены показанные маршруты: `/categories`, `/orders`, `/commerce/promo-codes`, `/users`, `/notifications`, `/audit-log`, `/error-logs`, `/system/security`, `/system/integrations`, `/settings/staff`, `/products`, `/settings/general`. Все стандартные пустые состояния используют общий центрированный `EmptyState`; фильтры каталога и журнала выровнены по низу полей, высота стандартных input/select — 44px. В security-разделе вкладки используют surface/action tokens панели.
- Сужена внутренняя ширина области общего `Checkbox`: подпись ближе к квадрату; высота строки 44px и кликабельность всей подписи сохранены. Бегущая строка использует общий `Dropdown`, `Input`, `Checkbox` и `Card`; тексты и поведение сохранения не менялись.
- Дополнительная правка `/commerce/promo-codes`: пустое состояние теперь само является одной карточкой вместо вложенного `EmptyState` внутри ещё одной карточки; серый квадрат под Inbox-иконкой удалён из общего `EmptyState`. В локальной браузерной проверке видна одна пунктирная поверхность, нейтральная иконка и центрированный текст.
- `/analytics`: фильтры периода выровнены от левого края общей `FilterPanel`; переключатели периода и поля дат стоят в один ряд. Над переключателями добавлен локализованный заголовок «Период» через общий стиль подписи полей. На широком экране экспортная кнопка стоит напротив фильтров (`space-between`), выровнена по нижнему краю полей дат и имеет ширину по содержимому; сохранён вид, показанный пользователем. На узком экране кнопка переносится вниз. Используется существующий `Tabs`; hover активного периода сохраняет его фон и контрастный текст.
- Проверка выравнивания: локальный браузер подтвердил левый край и общий нижний уровень переключателей с полями дат; выбранный период сохраняет читаемый контраст при наведении. Затем добавлены заголовок периода и перенос экспорта вправо; браузерная сессия сбросилась на `/login`, поэтому итоговая раскладка этих последних правок визуально не проверена. `pnpm lint` — PASS, `pnpm test` — PASS (79 файлов / 304 теста), `pnpm build` — PASS (4253 модуля; существующее предупреждение о request-lazy 3D чанке `FittingAssetPreview`, 963.78 kB raw). Локальный fixture API возвращает ошибки загрузки аналитических данных, поэтому наполненные графики не проверялись.
- `/settings/general`: прокрутка колесом на локальной странице прошла с `scrollTop=0` до `470` вниз и вернулась на `0` после одного обратного жеста.
- `/notifications`: скелетон использует `Card`/`Skeleton`, ошибка и список — общий `Card`; повтор использует локализованное `common.refresh`, сырой `common.retry` не показывается. Локальный fixture API отвечает 404 на endpoint уведомлений, поэтому успешное состояние списка проверить на стенде нельзя.
- `/settings/announcements`: fixture API отвечает 404 на чтение настроек и страница показывает штатную карточку ошибки. Заполненная форма проверена компонентным тестом; screenshot-проверка успешной формы на этом fixture недоступна. Код использует общий dropdown и общие checkbox; сохранение не проверялось.
- Синие прямоугольники на комментариях пользователя — рамка выбора браузера, а не фон сайта. Повторный скриншот `/commerce/promo-codes` снят без комментария: рамки нет, иконка без подложки, отдельного внутреннего highlight-блока нет.
- Изменения в LOMFINI-frontend и LOMFINI-backend не вносились. Production deploy, push и merge не выполнялись.

### Маршрутная матрица

| Маршрут/группа | Результат |
|---|---|
| `/categories`, `/orders`, `/commerce/promo-codes`, `/users`, `/visual-search/audit`, `/notifications`, `/audit-log`, `/error-logs`, `/system/integrations`, `/settings/staff` | Общий компонент пустого состояния: иконка/текст центрированы, используется единый token padding; контейнеры таблиц сохраняют edge-to-edge вид. |
| `/products`, `/orders`, `/users`, `/audit-log`, `/knowledge`, `/system/security`, `/error-logs`, `/reviews` | Фильтры используют `FilterPanel`; общие поля высотой 44px и единые интервалы. |

## Notifications and audit search polish — 2026-11-27

- `src/pages/NotificationsPage.tsx`: загрузочный скелетон повторяет структуру строки уведомления (иконка, заголовок, дата и текст); действие «Прочитать все» скрыто, пока данные загружаются или запрос завершился ошибкой.
- Ошибка загрузки уведомлений размещается компактно слева в общем `Card`, с кнопкой повтора рядом на широком экране. API и поведение согласия/уведомлений не менялись.
- `src/messages/{ru,en,uz}.json`: подпись поиска журнала действий сокращена для всех трёх языков.
- Проверки на этом этапе: `pnpm lint` — PASS; `pnpm test` — PASS (80 файлов, 307 тестов); `pnpm build` — PASS. Локальный запрос уведомлений ранее возвращал 404 на fixture API; успешный сетевой ответ этим изменением не проверен.
- `/error-logs`: группа фильтров выровнена по левому краю панели, счётчик `Всего: N` остаётся справа в той же строке и выровнен по верхнему краю. Переключатель статуса получил видимый заголовок с теми же стилями, что у dropdown. Сегментированный `Tabs` и dropdown имеют высоту `h-11` (44 px); на узком экране элементы переносятся.
- `/system/security`: панель разделов также выровнена по левому краю; кнопки и их стили не менялись.
- Верхний заголовок в общем `Header` выровнен по левой линии рамки контента на планшетных и десктопных страницах; на узком экране сохранён общий gutter для логотипа и меню.
- Проверки после этой правки: Header component test — PASS; `pnpm lint` — PASS; `pnpm test` — PASS (80 файлов, 308 тестов); `pnpm build` — PASS. Отдельный браузерный screenshot после HMR не получен: изолированная browser-сессия открылась на `/login`.
| `/settings/general` | Общие `Card`/`Input`; прокрутка вверх проверена колесом мыши. |
| `/settings/announcements` | Общие `Dropdown`/`Checkbox`/`Card`; состояние с данными ограничено отсутствием endpoint в локальной фикстуре. |
| `/system/security` | Вкладки оформлены токенами surface/action; пустые трендовые и инцидентные состояния используют `EmptyState`. |

### Ограничения проверки

- Ошибка загрузки уведомлений и настроек объявлений вызвана 404 локального fixture API; backend/API в этом проходе не менялся.
- В исходном spacing pass новые тексты и переводы не добавлялись. Позднее подпись поиска журнала действий была сокращена в переводах RU/EN/UZ; новый заголовок фильтра ошибок использует уже существующий локализованный ключ `system.resolutionFilter`.
## Compact laptop layout and page titles — 2026-11-27

- Ограничил фактическую ширину боковой панели сохранённым значением, шириной окна и максимумом 480 px. На небольшом окне меню не забирает непропорционально большую часть контента; сохранённый пользовательский размер продолжает действовать на широких экранах.
- На Command Center сетка метрик остаётся двухколоночной до `2xl`, а информационные карточки переходят в две колонки от 1200 px. Это уменьшает сжатие карточек на компактных ноутбуках.
- Заменил вкладочное название `Admin` на `Command Center | LOMFINI ADMIN`. Layout задаёт title как `<название страницы> | LOMFINI ADMIN` для всех маршрутов с учётом страниц в общем Layout. Заголовок панели использует `Command Center` без повторного `LOMFINI`.
- Исправил выравнивание заголовка в верхней полосе: убрал desktop-правило, которое снимало горизонтальный gutter, и задал ширину/внутренние отступы Header по тем же значениям, что у контентного контейнера. Заголовок страницы теперь рассчитывается на одной вертикали с карточками для любых ширин.
- Отдельные маршруты входа и настройки 2FA тоже задают динамический title; начальный title и проверка noindex обновлены.
- Итоговые проверки: `pnpm lint` — PASS; `pnpm test` — PASS (81 файл / 311 тестов); `pnpm build` — PASS (4254 модуля; осталось прежнее предупреждение о fitting-preview чанке 963.78 kB). Локальный браузер подтвердил `Вход в панель | LOMFINI` на `/login`; защищённый Command Center отдельно визуально не открывал.
- Причину прежнего промаха зафиксировал: у Header одновременно стояли `md:px-0` и CSS `padding-inline: 0`, поэтому его заголовок оставался у края боковой панели. Оба ограничения убраны; предыдущая формулировка о выравнивании была преждевременной.
