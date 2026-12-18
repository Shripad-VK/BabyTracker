# Family Baby Tracker

Static site for tracking pregnancy and postpartum records. Data and images are stored in Google Drive. Excel export is generated in-browser.

## Setup

1. Google Cloud Console → enable Drive API → create OAuth 2.0 Client ID (Web)
2. Add authorized origins: `https://<your-username>.github.io` and `http://localhost:8080`
3. Create a Drive folder `BabyTracker`, copy its ID
4. Edit `js/drive.js`: replace `CLIENT_ID` and `FOLDER_ID`
5. Confirm `assets/config.dat` contains XOR+Base64 passwords
6. Push to GitHub, enable Pages (branch `main`, root)

## Usage

- Login page: select role + password
- After login: click "Connect Google Drive" to authorize
- Add records; images upload to Drive folder
- "Export Excel" downloads a `.xlsx` with one sheet per month
- Refresh the page to see others' records (no real-time sync)

## Security note

`assets/config.dat` is publicly visible. XOR+Base64 is obfuscation, not encryption. Anyone who views source can decode it. This only gates casual access.