# Image credits

**Every photograph on the site is demo content.** All of it is placed to show
layout and is to be replaced with Mehman Global Services' own photographs
before launch. The QA checklist in `16-qa-checklist.md` checks that none
survive.

Source: **Pexels** (https://www.pexels.com), used under the
[Pexels licence](https://www.pexels.com/license/) — free for commercial use,
no attribution required, though it is given here as a matter of record.
Files were downloaded to `public/img/` so the site has no runtime dependency
on a third-party CDN.

Each file is referenced by `https://www.pexels.com/photo/<id>/`.

| File | Pexels id | Shows | Replace with |
|---|---|---|---|
| hero-trade-test.jpg | 3678228 | Arc welding, dark | A trade test at the Dhaka centre |
| hero-construction.jpg | 5504388 | Tower cranes | A project the agency has crewed |
| hero-departure.jpg | 2958530 | Airport terminal at dusk | A batch departure from Dhaka |
| intro-office.jpg | 1181738 | Team meeting | The Banani office or staff |
| card-welding.jpg | 2880871 | Welder with sparks | A welding candidate under test |
| card-construction.jpg | 3862371 | Worker in hi-vis | A deployed construction crew |
| card-logistics.jpg | 4480982 | Warehouse aisle | A logistics placement |
| card-hospitality.jpg | 8629103 | Chef plating | A hospitality placement |
| card-bulk.jpg | 4170184 | Large site works | The Qatar corridor |
| card-leadership.jpg | 4872028 | Boardroom meeting | A coordinator with an employer |
| reach-gulf.jpg | 7178310 | Industrial plant | The Saudi corridor |
| reach-malaysia.jpg | 4481259 | Warehouse operations | The Malaysia corridor |
| ind-construction.jpg | 69483 | Urban construction | — |
| ind-oilgas.jpg | 208661 | Plant pipework | — |
| ind-mechanical.jpg | 6474492 | Worker in hard hat | — |
| ind-hospitality.jpg | 5953514 | Chef at the pass | — |
| ind-facility.jpg | 4483938 | Warehouse staff | — |
| ind-logistics.jpg | 4480794 | Warehouse aisle | — |
| ind-healthcare.jpg | 4006979 | Hospital corridor staff | — |
| ind-manufacturing.jpg | 6804258 | Molten metal pour | — |
| video-tradetest.jpg | 3379761 | Welder at work | Poster for the real clip |
| video-briefing.jpg | 3862384 | Worker reading documents | Poster for the real clip |
| video-arrival.jpg | 1719490 | Airport arrivals sign | Poster for the real clip |
| hero-workers-crowd.jpg | 38043248 | Crowd of workers in yellow hard hats | A batch briefing in Dhaka |
| about-team.jpg | 3183183 | Team at a table, from above | The office team |
| interview-handshake.jpg | 5668859 | Employer shaking a candidate's hand | A real interview or signing |
| site-crew.jpg | 38706752 | Crew on a construction site | A crew the agency deployed |
| docs-clipboard.jpg | 8293670 | Worker in hi-vis holding a clipboard | Document checks at the office |
| local-textile-worker.jpg | 31321016 | Smiling textile worker at a machine | A local placement |
| local-textile-team.jpg | 39351213 | Women working in a textile factory | A local placement |
| exec-meeting.jpg | 9034274 | Three professionals reviewing papers | An executive search meeting |
| exec-interview.jpg | 18848927 | Candidate and recruiter shaking hands | An executive interview |
| exec-handshake.jpg | 5439145 | Handshake by a window | An employer meeting |
| contact-desk.jpg | 7709268 | Agent with a headset at a laptop | The front desk or call team |
| hero-worker.jpg | from the approved design; id not recorded | Worker in a yellow hard hat holding a clipboard, the same shoot as docs-clipboard.jpg | A deployed worker |
| hero-welding.jpg | 3678228 (mirrored) | Arc welding, dark | A trade test at the Dhaka centre |
| trade-test.jpg | 3678228 (cropped) | Arc welding, dark | A trade test at the Dhaka centre |
| parallax-process.jpg | 3818947 | Structural steel | — |
| parallax-contact.jpg | 6726195 | Terminal concourse | — |

## Still needed from the client

- Photographs for every row above
- Partner and sister-concern logos (the walls use placeholder names today)
- Licence RL-2337, BAIRA membership and certificate scans
- Real video clips for the three poster slots
- The logo in vector form (AI, EPS or SVG)

Two photographs were dropped when the duplicate card grids were cut (D-051):
`card-skilled.jpg` and `reach-local.jpg`. Nothing references them and they are
no longer in `public/img/`.

## Logos

`public/img/logos/` holds **fourteen marks drawn for this project** (D-054) —
ten partners and the four sister concerns — against the invented company names
already in the fixtures. They are not traced from, or modelled on, any real
company's identity: each is a plain geometric figure beside a wordmark, sized
and weighted so the wall can be judged for rhythm before the real logos exist.
Both walls carry a visible note saying so.

| File | Stands in for |
|---|---|
| al-noor.svg, gulf-marine.svg, desert-rock.svg, pearl-facility.svg, nakheel-catering.svg, arabian-steel.svg, delta-mep.svg, seaboard-logistics.svg, orchid-hospitality.svg, pioneer-plant.svg | The employer logos on "Employers we deploy to" |
| mehman-travels.svg, mehman-training.svg, mehman-testing.svg, mehman-logistics.svg | The group's own marks on "Sister concerns" |

Replace each file in place, keeping the path, and the wall needs no code change.
The wordmarks are set in `Arial, Helvetica, sans-serif` and deliberately do not
name Inter: a standalone SVG is drawn with whatever font the viewer has, and a
font named Inter on the build machine turned out to be a symbol set.

## Document placeholders

`public/img/docs/` holds **six drawn placeholders** standing in for scans the
client has not supplied: a recruiting licence, an association membership, a
trade registration, an ISO certificate, a demand letter and a letter of
appreciation. Each is a plain ruled sheet that says on its face that it is a
placeholder, so a reviewer cannot mistake one for a real certificate.

They are used by the Legal Documents, Success Records and Letter of
Appreciation pages. Replace each with the real scan, keeping the alt text
accurate, and note that demand letters must have personal data redacted before
upload — the editor field says so, and nothing in the system can check it for
the editor.

Added 2026-12-23 (D-164), downloaded at 1920 px, cropped to 3:2 and saved at JPEG quality 76. Stock is kept off the Gallery page, the Gallery album and the Success records / Letter of appreciation pages, where a visitor reads a photograph as the agency's own work.
