# Removing the Temporary Holiday Theme

Follow these steps in order to cleanly remove the holiday theme after the holidays.

## 1. Remove Imports and Usages First

1. **`src/components/Navbar.jsx`**
   - **Line 7:** Delete `import { NavSnow } from '../holiday/Festive'; // HOLIDAY`
   - **Line 73:** Delete `<NavSnow /> {/* HOLIDAY */}`

2. **`src/pages/Home.jsx`**
   - **Line 8:** Delete `import { SittingSanta } from '../holiday/Festive'; // HOLIDAY`
   - **Line 132:** Remove `<SittingSanta /> {/* HOLIDAY */}` so the line returns to `Simple tools for <br />`

## 2. Delete the Holiday Folder

After all imports and usages above have been removed, delete the entire folder:

- `src/holiday/` (contains `Festive.jsx`, `festive.css`, and this `REMOVE.md`)

## 3. Verify

Run `npm run build` in `frontend/` to confirm the site builds cleanly without the holiday code.
