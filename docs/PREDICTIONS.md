# Launch predictions

The physics partner sends one launch at a time. The site stores it and shows it on the matching launch page. Nothing in this folder is a live prediction. The only sample is `tests/fixtures/predictions.json`, and it is for tests and screenshots.

## Storage

Predictions use the Redis store the site already uses for alerts. Production and Preview already have `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Do not create a second store.

To confirm the store is still connected:

1. Open [liftoff-club](https://vercel.com/partiqules-projects/liftoff-club).
2. Click **Storage**.
3. You should see the existing Redis store. Leave it connected to this project.
4. Click **Settings**, then **Environment Variables**.
5. Confirm `KV_REST_API_URL` and `KV_REST_API_TOKEN` are listed for Production and Preview.

If those two names are missing:

1. On the project page, click **Storage**.
2. Click **Create Database** or **Browse Marketplace**.
3. Choose **Upstash** and then **Redis**.
4. Connect the new store to **liftoff-club**.
5. Leave Production and Preview checked.
6. Click **Connect** or **Create**.
7. Return to **Settings**, then **Environment Variables**, and confirm `KV_REST_API_URL` and `KV_REST_API_TOKEN` are present.

## Token

`POST /api/predictions` requires `PREDICTIONS_TOKEN`. The public site does not use this token to read.

1. Open [Environment Variables](https://vercel.com/partiqules-projects/liftoff-club/settings/environment-variables).
2. Click the empty **Key** field. If the form is collapsed, click **Add Environment Variable** first.
3. Type `PREDICTIONS_TOKEN`.
4. Paste a long random secret into **Value**. Do not reuse another project secret.
5. Check **Production** and **Preview**.
6. Click **Save**.
7. Open **Deployments**.
8. Open the latest Production deployment.
9. Click the three dots, then **Redeploy**, then confirm.

Preview deploys pick up the Preview value on the next push. A running deployment does not see a new variable until it is redeployed.

## Send a prediction

`schemaVersion` is `1`. These fields are required on the launch: `schemaVersion`, `name`, `vehicle`, `payload`, `site`, `windowMT`, `status`, `predictions`.

`windowMT` must include the Mountain Time date as `YYYY-MM-DD`. The site matches a launch by name plus that date.

Each launch has 3 to 5 predictions. Required on each one: `text`, `confidence` (a number from 0 to 100), `basis` (`simple` and `detailed`), `outcome`, `grade`, `note`.

Before the flight, `grade`, `outcome`, and `note` are `null`. After the flight, `grade` is `hit`, `partial`, `miss`, or `incomplete`. A hit, partial, or miss needs `outcome` and `note`. `incomplete` means the data to grade it was never published: `note` is required, and `outcome` may stay `null`. Incomplete predictions are left out of the hit rate and the calibration. A partial counts as half a hit.

Optional keys, sent only when you have them:

- `category`: one of `ascent`, `staging`, `landing`, `orbit`, `weather`, `reentry`, `payload`
- `keyNumbers`: a list of `{ "label", "value", "unit" }`
- `whatWouldChangeOurMind`: `{ "simple", "detailed" }`
- `kid`: `{ "question", "why", "watchFor" }`. The question is yes or no. If `kid` is missing, the site uses the claim as the question.
- `review`: the morning after writeup, with `summary`, `timeline`, `highlights`, `surprises`, `telemetryCheck`, and `sources`

Any other key is rejected. Text is stored and shown as plain text.

```bash
curl -sS -X POST https://liftoffclub.app/api/predictions \
  -H "Authorization: Bearer $PREDICTIONS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "schemaVersion": 1,
    "name": "Paper rocket sample",
    "vehicle": "Paper rocket",
    "payload": "Weather satellites",
    "site": "The coast",
    "windowMT": "2026-12-17 5:36 PM MT",
    "status": "upcoming",
    "predictions": [
      {
        "text": "The tower catches the booster on the first try.",
        "confidence": 70,
        "category": "landing",
        "basis": {
          "simple": "The booster has to cancel its whole fall with a landing burn, firing its engines downward until it hovers between the tower arms at almost zero speed.",
          "detailed": "The landing burn has to kill the downward speed before the arms can close."
        },
        "kid": {
          "question": "Will the tower catch the rocket?",
          "why": "The booster has to slow all the way down and hover between the arms.",
          "watchFor": "A bright flame pointing down, then a hover by the tower."
        },
        "keyNumbers": [{ "label": "Height", "value": "100", "unit": "km" }],
        "whatWouldChangeOurMind": {
          "simple": "Thick clouds would change the call.",
          "detailed": "A low cloud deck would make the climb less sure."
        },
        "outcome": null,
        "grade": null,
        "note": null
      },
      {
        "text": "You will see the flame for more than a minute.",
        "confidence": 70,
        "basis": {
          "simple": "The path goes up a long way before the engines stop.",
          "detailed": "The first burn lasts long enough to stay in view."
        },
        "outcome": null,
        "grade": null,
        "note": null
      },
      {
        "text": "The landing will be on a ship.",
        "confidence": 55,
        "category": "landing",
        "basis": {
          "simple": "The ship is waiting in calm water.",
          "detailed": "The booster aims for the ship when the sea stays calm."
        },
        "outcome": null,
        "grade": null,
        "note": null
      }
    ]
  }'
```

Send the same name and the same date again to replace that launch. `GET /api/predictions` returns the stored launches and does not need the token.

A partial counts as half a hit on the track record page. Predictions we could not check are not counted.
