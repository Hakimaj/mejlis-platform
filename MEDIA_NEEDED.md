# Media still required

External photo sourcing was stopped because the environment refused HTTPS access to Wikimedia Commons. No real-photo URL or license has been guessed. Add only URLs that have been checked for HTTP 200, image content type, at least 800px width, allowed license, authorship, and a source page. Every real building in the seeds is fictionalized sample data; captions must stay generic and identify the photo as a sample.

## Current inventory and resulting state

| Slot | Entity/count | Current source before this change | Current state | Needed media/search terms |
|---|---:|---|---|---|
| Institution photos: masjids | 24 public seed records, 48 URLs | `picsum.photos` randomized subjects | Removed; records now resolve category-specific catalog IDs when assets exist; local mosque illustration shown until then | `mosque exterior Ethiopia`, `Grand Anwar Mosque Addis Ababa`, `Al-Nejashi Mosque Negash`, `Harar mosque`, `Gondar mosque`, `Dessie mosque`, `Bahir Dar mosque` |
| Institution photos: madrasas | 6 records, 12 URLs | `picsum.photos` randomized subjects | Removed; Quran-study/madrasa catalog assignment is ready | `Quran study classroom`, `students with Quran books`, `Quran on rehal` (avoid identifiable children) |
| Institution photos: Islamic schools | 3 records, 6 URLs | `picsum.photos` randomized subjects | Removed; school/classroom catalog assignment is ready | `Islamic school building Ethiopia`, `classroom`, `school interior` |
| Institution photos: charities | 3 records, 6 URLs | `picsum.photos` randomized subjects | Removed; giving/food catalog assignment is ready | `food parcel distribution volunteers`, `community charity food packing`, `dignified food assistance` |
| Other institution types / income properties | 24 records: 6 madrasa, 4 harima, 4 iddir, 3 school, 3 charity, 4 income property | No seeded public photos for non-public record types | No picture slots exposed for records not marked public; do not assign a false photo | For future public property cards: `waqf property Ethiopia`, `mosque-owned shop` |
| Campaign cover images | 15 campaigns | No seed cover images | Semantic media-ID assignments are ready; matching catalog is empty so cards use local campaign illustration | See campaign categories below |
| Campaign galleries | 0 seeded galleries | None | No gallery assets to assign | Assign per campaign type if galleries are added |
| Announcement covers | 14 announcements; 1 referenced a nonexistent local `jamia-building.jpg` | Missing local path or no image | Missing path removed; category-based media-ID assignment ready; local announcement illustration shown | See announcement categories below |
| Event covers | 8 events | No seed cover images | Semantic media-ID assignment ready; no photo sources available | `meeting hall`, `Ramadan iftar`, `Quran graduation`, `community event` |
| Home hero / about sections | 0 photo slots | No photos | No photo slot currently exists | No photo needed |
| Named people avatars | No seeded stock-photo URLs found | Initial/avatar components; person photo field is upload-only | No stock faces assigned; upload preview remains for user-selected files | No stock photos; use localized initials |
| Admin upload previews | User-selected files only | Local file preview / mock upload path | Kept separate from sample catalog and continues to take precedence when supplied | None |
| Map markers and popups | Public directory, public detail preview, admin registry and admin pin pickers | Leaflet markers; public popup had no image | Shared popup accepts an institution media ID and renders the local type illustration until one is available | Same photo requirements as the related institution |
| Directory cards / admin details | Public directory and institution details plus registry details | Reused institution `picsum.photos` values | Now use `SmartImage` and local type fallback | Same photo requirements as the related institution |
| Logos / empty states | No external photo sources found in code search | Existing branding and text/icon empty states | Unchanged | None |
| Map tiles | 3 prior Leaflet setups | OpenStreetMap tile server | Not a subject photo; remains OSM with attribution | None |

## Required catalog quantities and subject tags

These are not yet filled because no URL could be verified:

| Minimum | Slot description | Search keywords |
|---:|---|---|
| 12 | Distinct real mosque exteriors, ideally Ethiopian | `Ethiopian mosque exterior`, `mosque minaret dome`, `mosque exterior East Africa` |
| 6 | Mosque prayer-hall interiors | `mosque prayer hall interior`, `mosque interior rows` |
| 4 | Mosque construction / scaffolding | `mosque under construction`, `mosque foundation scaffolding` |
| 4 | Madrasa and Quran study | `Quran study`, `madrasa classroom`, `Quran books rehal` |
| 3 | Islamic school / classroom | `Islamic school classroom`, `school building Ethiopia` |
| 4 | Food distribution / iftar | `iftar meal spread`, `food parcel packing volunteers`, `community food distribution` |
| 3 | Giving / Zakat | `charitable giving hands`, `Zakat food staples`, `charity donation hands` |
| 2 | Education | `Quran books education`, `classroom learning materials` |
| 2 | Emergency / relief | `relief supplies`, `aid distribution supplies` |
| 2 | Ramadan | `Ramadan lantern crescent`, `Ramadan iftar` |
| 2 | Eid | `Eid prayer congregation from behind`, `Eid mosque prayer distance` |
| 2 | Hajj | `Kaaba pilgrimage`, `Hajj pilgrims` |
| 2 | Meeting | `community meeting conference hall`, `meeting table hall` |

For Wikimedia assets, provide the Commons file page and API metadata, author, allowed license and license URL, and verify 400/800/1200 width variants. Unsplash/Pexels candidates must use their official photo CDN/source pages and permitted license. Do not send children’s faces, exploitative imagery, visible watermarks, unrelated religious buildings, or real person portraits as avatars.
