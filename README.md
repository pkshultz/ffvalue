# FF Value

FF Value works out what a frequent flyer program really returns in dollars, after card fees. It replays the same year of flights and card spending in six US programs, and shows members how their return compares with everyone else's.

Built with Supabase (Postgres, Auth, Row Level Security), React and TypeScript.

![My value: net return for the last 12 months, split into points and benefits](docs/my-value.png)

| Compare programs | Compare members |
|---|---|
| ![The same year valued in six programs](docs/compare.png) | ![Percent back for each member, by program](docs/community.png) |

## What it does

- **Track** past and planned flights, card spending, benefits used and points redeemed.
- **Value** it all: points earned × value per point + benefits used − card fees.
- **Compare** the same activity in Delta, United, American, Alaska, Southwest and JetBlue, using an equivalent status and card in each.
- **Rank** members by percent back or net dollars. Sharing is opt-in, and only totals are ever shown.
- **Leave** at any time: deleting an account removes every row that belonged to it.

## Design

There is no separate backend. The browser talks to Supabase, and Postgres decides what each person can see and does all the math.

- **Row Level Security on every table.** People can reach only their own rows. Column-level grants stop users from editing protected fields on their own profile.
- **One valuation engine, in SQL.** The dashboard, comparison and community pages all call the same function, so they can't disagree and a browser can't submit a made-up score.
- **Two levels of access for functions.** Personal functions run as the caller, under RLS. The two community functions use `security definer` to total other members' rows, and return only totals for members who opted in.
- **Rates with start dates.** Airlines change their rules, so each earning rate has an effective date and a flight uses the rate for its travel date. Southwest's January 2027 changes are already in place.
- **Rules enforced by the database.** For example, composite foreign keys mean spending can only be logged on a card the user holds, so its annual fee always counts.
- **Types generated from the schema,** so a wrong table or column name fails the build.

| Path | Contents |
|---|---|
| [`supabase/migrations`](supabase/migrations) | Tables, policies, valuation engine and airline data |
| [`supabase/tests`](supabase/tests) | Database tests |
| [`src`](src) | React app |
| [`e2e`](e2e) | Browser tests |

## Tests

- **Database (pgTAP):** 37 checks. Valuations are compared with sums worked out by hand, and privacy rules are tested by signing in as one user and trying to read another's data.
- **Browser (Playwright):** the full journey from sign-up to deleting the account, plus every page at desktop and phone sizes.

GitHub Actions runs the lint, the build and both sets of tests on every push.

## Run it locally

You need Node 22.12 or later, Docker running, and Google Chrome for the browser tests.

```bash
npm install
npm run db:start
cp .env.example .env.local
```

Paste the publishable key from `npx supabase status` into `.env.local`, then:

```bash
npm run dev
```

Open http://localhost:5173 and choose **Open the demo account**. The demo members are made up and exist only in the local database.

| Command | What it does |
|---|---|
| `npm run test:db` | Run the database tests |
| `npm run test:e2e` | Run the browser tests |
| `npm run db:reset` | Rebuild the local database from migrations and demo data |
| `npm run db:types` | Regenerate TypeScript types after a schema change |

## Deployment

The site is static files on Cloudflare Workers ([`wrangler.jsonc`](wrangler.jsonc)), talking to a hosted Supabase project. Cloudflare builds with `npm run build`, deploys with `npx wrangler deploy`, and needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as build variables. Database changes are applied with `npx supabase db push --remote`, which leaves out the demo data.

## Data and limits

Program and card rules were checked on December 30, 2026. They change often, so confirm them with the airline or card issuer before making a decision.

- **From the issuer's own page:** Delta, United and Southwest Priority cards; Delta status thresholds.
- **From news and review sites:** Citi and JetBlue cards, Southwest Plus, and airline earning rates.
- **Estimates:** Atmos cards, JetBlue Mosaic thresholds, Southwest Plus anniversary points, United's premium-cabin rates, which benefits come with each status, and the default dollar value of each benefit.
- **Not modeled:** welcome bonuses, Southwest Companion Pass, United's four-flight minimum, partner flights, and distance-based Atmos earning.

FF Value is not affiliated with any airline or card issuer.

## License

[MIT](LICENSE)
