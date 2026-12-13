# Al Nasr English Nursery

## Shared layout

Each content page opens with a full-width photo, the book and sunrise mark and the menu. The upper fade ends at 80px. A second fade sits behind the heading and the line below it. The middle of the photograph stays clear. See [BRAND.md](BRAND.md) for the palette, typography and page details.

The programme pages pair three portrait images with learning activities. Each image precedes its text on a phone. The two sides alternate on wider screens. [site.css](site.css) sets the crop for each cover.

Every page ends with the visit invitation, telephone and Instagram links, the map and reviews, then the [Footer with Big Wordmark](https://21st.dev/@vilqor/components/wordmark-footer). The mobile footer uses three expandable lists. The [error page](404.html) replaces the photo cover with links back to Home, Programmes and Contact.

## Content and images

- [06 524 4454](tel:+97165244454) is the landline for tours. The floating call button uses the same number. [Instagram](https://www.instagram.com/nasr.nursery/) is available on Contact, in the closing invitation and in the footer.
- The directions and reviews links share the [nursery’s Maps pin](https://www.google.com/maps/search/?api=1&query=Al%20Nasr%20English%20Nursery%20Sharjah&query_place_id=ChIJeYjQBLJZXz4RnXz0eJJJg_8). The closing invitation shows the rating without a review count.
- The 32 approved photographs illustrate possible moments in a nursery day. The Home cover changes at 768px. The four programme covers show story time, indoor play and painting.
- Portraits use a 4:5 crop. On the wide Indoor play cover the standing adult’s head falls above the frame. The phone cover and programme card show the full scene.
- The gallery moves the selected picture into its viewer. Contact uses the closing photo as its opening cover and the book corner in its invitation.

## Image map

| Page | Hero | Body images in order | Closing |
|---|---|---|---|
| [Home](index.html) | hero-mobile / hero-wide | detail-1, svc-bilingual, svc-islamic, svc-play, svc-creative, step-tour, guide-bag, gallery-1, gallery-3 | closing |
| [Programmes](programmes.html) | learning-shelf | svc-bilingual, svc-islamic, svc-play, svc-creative, step-bi-story | closing |
| [Bilingual learning](programmes/bilingual-learning.html) | svc-bilingual | step-bi-story, step-bi-circle, step-bi-blocks, about-nursery | closing |
| [Islamic studies](programmes/islamic-studies.html) | svc-islamic | step-is-values, step-is-listen, step-is-share, snack-table | closing |
| [Indoor play](programmes/indoor-play.html) | svc-play | step-play-tunnel, step-play-balance, step-play-soft, play-hall | closing |
| [Creative learning](programmes/creative-learning.html) | svc-creative | step-cr-paint, step-cr-clay, step-cr-music, detail-2, gallery-1 | closing |
| [Visit & enrol](visit-and-enrol.html) | snack-table | step-call, step-tour, learning-shelf, step-bi-circle, step-play-soft, step-cr-paint, guide-bag, step-firstday | closing |
| [Parents’ guide](parents-guide.html) | guide-bag | snack-table, detail-1 | closing |
| [Style inspiration](style-inspiration.html) | gallery-2 | gallery-1, gallery-3, learning-shelf, play-hall, detail-1 | closing |
| [About](about.html) | about-nursery | learning-shelf | closing |
| [FAQ & tours](faq.html) | play-hall | Text and links | closing |
| [Contact](contact.html) | closing | step-call | about-nursery |

## Sections between the cover and visit invitation

### [Home](index.html)

1. A story in two languages
2. Our programmes
3. Come for a look around
4. Ready for the first morning?
5. Style inspiration

### [Programmes](programmes.html)

1. What draws your child in?
2. Start with a favourite

### [Bilingual learning](programmes/bilingual-learning.html)

1. Two names for the same bird
2. What’s included
3. From a page to play
4. Back to the book
5. Who it’s for
6. Parents’ questions
7. Programme tour invitation

### [Islamic studies](programmes/islamic-studies.html)

1. A place beside a friend
2. What’s included
3. Kindness on the rug
4. Around a little table
5. Who it’s for
6. Parents’ questions
7. Programme tour invitation

### [Indoor play](programmes/indoor-play.html)

1. Where does the tunnel go?
2. What’s included
3. Across the play hall
4. Look from down low
5. Who it’s for
6. Parents’ questions
7. Programme tour invitation

### [Creative learning](programmes/creative-learning.html)

1. A line with a sound
2. What’s included
3. From paint to percussion
4. Following a mark
5. Who it’s for
6. Parents’ questions
7. Programme tour invitation

### [Visit & enrol](visit-and-enrol.html)

1. Eight steps to the first day
2. Questions before your visit?

### [Parents’ guide](parents-guide.html)

1. Pack the bag together
2. A practice morning
3. A familiar game
4. A goodbye to practise

### [Style inspiration](style-inspiration.html)

1. Paper and wood
2. At child height
3. A closer look

### [About](about.html)

1. Two languages in Al Azra
2. One small choice
3. What comes from home

### [FAQ & tours](faq.html)

1. How a tour works
2. Before you come

### [Contact](contact.html)

1. Find Al Nasr English Nursery
2. For your first call

## Slot inventory

The table records each source size, the largest published WebP and the photo description used for alternative text.

| Slot | Source size | Largest WebP | Source | Photo description |
|---|---|---|---|---|
| hero-mobile | 720 × 1280 | 720 × 1280 | real | Daylight falls on wooden stacking rings, low shelves and a round table beside a sage rug. |
| hero-wide | 1280 × 720 | 1280 × 720 | real | A bright classroom with floor cushions, a low book ledge and small tables by the windows. |
| svc-bilingual | 864 × 1152 | 864 × 1080 | real | A teacher shows a picture book to children sitting on a sage rug. |
| svc-islamic | 864 × 1152 | 864 × 1080 | real | Children sit in a semicircle listening to a story beside a book on a low stand. |
| svc-play | 864 × 1152 | 864 × 1080 | real | Two children climb a low wooden arch beside soft play shapes as a teacher watches. |
| svc-creative | 864 × 1152 | 864 × 1080 | real | Children and a teacher paint with watercolours on a large sheet of paper. |
| step-bi-story | 864 × 1152 | 864 × 1080 | real | A child sits on a cushion with an open picture book. |
| step-bi-circle | 864 × 1152 | 864 × 1080 | real | A teacher claps as children sit in a circle on a rug. |
| step-bi-blocks | 864 × 1152 | 864 × 1080 | real | Small hands sort wooden shapes and coloured discs in a tray. |
| step-is-values | 864 × 1152 | 864 × 1080 | real | One child passes another a wooden toy from a basket as a teacher kneels beside them. |
| step-is-listen | 864 × 1152 | 864 × 1080 | real | Children on cushions face a teacher and listen. |
| step-is-share | 864 × 1152 | 864 × 1080 | real | Hands reach for apple slices on a wooden plate beside small cups. |
| step-play-tunnel | 864 × 1152 | 864 × 1080 | real | A child crawls through a sage fabric tunnel on a padded floor. |
| step-play-balance | 864 × 1152 | 864 × 1080 | real | A child holds a teacher’s hand while crossing a low wooden beam. |
| step-play-soft | 864 × 1152 | 864 × 1080 | real | Children build with large soft blocks in sage, oat and &#116;erracotta. |
| step-cr-paint | 864 × 1152 | 864 × 1080 | real | A child in a smock paints at a low easel. |
| step-cr-clay | 864 × 1152 | 864 × 1080 | real | Small hands shape clay on a wooden board. |
| step-cr-music | 864 × 1152 | 864 × 1080 | real | A child taps a small drum beside wooden shakers and a xylophone. |
| learning-shelf | 864 × 1152 | 864 × 1080 | real | Woven baskets, stacking rings and sorting bowls on a low wooden shelf. |
| play-hall | 864 × 1152 | 864 × 1080 | real | Soft blocks and a wooden climbing arch near tall play hall windows. |
| snack-table | 864 × 1152 | 864 × 1080 | real | Fruit, little cups and folded linen on a low table. |
| step-call | 864 × 1152 | 864 × 1080 | real | A parent holds a phone near a soft toy and an open notebook. |
| step-tour | 864 × 1152 | 864 × 1080 | real | A teacher points out a reading corner to a visiting parent. |
| step-firstday | 864 × 1152 | 864 × 1080 | real | A parent holds a child’s hand as a teacher welcomes them at the classroom door. |
| guide-bag | 864 × 1152 | 864 × 1080 | real | A canvas bag, spare clothes, a water bottle and a soft toy on a bench. |
| about-nursery | 864 × 1152 | 864 × 1080 | real | Floor cushions and a basket by a low shelf of picture books. |
| detail-1 | 1024 × 1024 | 1024 × 1024 | real | Smooth wooden rings and rounded blocks in soft colours. |
| detail-2 | 1024 × 1024 | 1024 × 1024 | real | Sage and &#116;erracotta pastels leave looping marks on thick cream paper. |
| gallery-1 | 864 × 1152 | 864 × 1080 | real | Abstract paintings in sage and &#116;erracotta hang from small wooden pegs. |
| gallery-2 | 864 × 1152 | 864 × 1080 | real | Two wooden chairs and a vase of flowers by sunlit linen curtains. |
| gallery-3 | 864 × 1152 | 864 × 1080 | real | Small hands stack smooth wooden blocks into a tower on a rug. |
| closing | 864 × 1152 | 864 × 1080 | real | Late sunlight falls on tucked-in chairs and baskets of toys. |
