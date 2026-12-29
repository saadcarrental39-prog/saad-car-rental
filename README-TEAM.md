# Team page (/team) and the owner app

- Owner app > **Team** tab (it replaces the old Orders tab): add / edit / hide / delete owners, engineers, managers, drivers and staff, with a photo (camera or gallery), title, bio, city, languages, experience, skills, "English speaking" badge and optional WhatsApp/Facebook/LinkedIn. Move people up or down. Changes show on the website /team page in about 30 seconds, no rebuild.
- Built-in list (before the first save): Noor Gull (Owner), Umer Gull (Owner), Muhammad Hasin (Software Engineer). Edit it in `src/seo/data/team.js` only if you want to change what search engines see at first; the app list replaces it as soon as you save a member.
- Drivers: group "Driver" gets its own section ("Our professional drivers"). Do not tick "show WhatsApp" for drivers unless you want customers to message them directly.
- The Orders tab is gone. New website bookings still arrive: they appear in the **Deals** tab (with the new-booking alert and the number on the app icon). The server still keeps the order records because Deals reads them.
