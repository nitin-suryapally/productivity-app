# Productivity

A personal app for tasks, habits, goals and ideas. Built with Next.js 16 and MongoDB, and deployed on Vercel.

## Quick-add syntax (tasks)

`gym every mon 7am !high #health`

| You type | Meaning |
|---|---|
| `today`, `tomorrow`, `fri`, `dec 20`, `7am`, `next week` | due date/time (natural language) |
| `every day` / `daily`, `every week`, `every month`, `every mon, wed and fri` | repeats |
| `!high` `!med` `!low` (or `!h` `!m` `!l`) | priority |
| `#anything` | tags (lowercased) |

Ticking off a repeating task logs the completion and moves its due date to the next scheduled day.

Ideas use `#tags` the same way. On the Ideas page, tap 🎤 to dictate. Dictation only works in Chrome and Edge, and Chrome sends the audio to Google to transcribe it; only the text is saved.

## Run locally

```bash
cp .env.example .env.local   # then fill in the values
npm install
npm run dev                   # http://localhost:3000
npm test                      # parser + recurrence tests
```

## 1. Create the database (MongoDB Atlas, free)

1. Sign up at https://www.mongodb.com/cloud/atlas/register.
2. **Create cluster**, choose **M0 (Free)**, and pick a region near you (for example Mumbai).
3. **Database Access** → add a database user with a username and a generated password. Save the password.
4. **Network Access** → **Add IP address** → `0.0.0.0/0` (allow from anywhere). This is needed because Vercel's servers have no fixed IP address. The database user's password is what protects your data.
5. **Connect** → **Drivers** → copy the connection string. Insert your password, and add a database name before the `?`:
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/productivity?retryWrites=true&w=majority`
6. Put that string in `.env.local` as `MONGODB_URI`.

## 2. Deploy (Vercel, free Hobby plan)

1. Push this folder to a **private** GitHub repo.
2. Go to https://vercel.com/new and import the repo. The defaults are correct.
3. Before clicking Deploy, open **Environment Variables** and add all four:
   - `MONGODB_URI`: the Atlas string from step 1
   - `APP_PASSWORD`: a long password. The app is on a public URL, so make it strong.
   - `SESSION_SECRET`: the output of `openssl rand -base64 48`
   - `APP_TZ`: your timezone, for example `Asia/Kolkata`. It controls what counts as "today".
4. Click **Deploy**. Open the URL and sign in.

**Install it like an app:** in Chrome, open the ⋮ menu → **Cast, save and share** → **Install page as app**.

## Notes and limits
- `vercel.json` pins the server to Mumbai (`bom1`), next to the Atlas cluster. If you move the database to another region, change it there too: every query travels between the two.
- To sign out every device, change `SESSION_SECRET` in Vercel and redeploy.
- Failed logins are slowed by 1 second but not locked out, so use a strong password.
- Not in v1: reminders, inbox, linking goals to tasks, undoing a recurring tick, dark mode.
