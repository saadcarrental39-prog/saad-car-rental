# Drop service (one-way drop from Islamabad to any city)

- Booking: Book Now -> choose **Drop** (next to Out of Station and Local). Form fields: your details, drop city (type or choose, 88 cities), pickup in Islamabad/Rawalpindi, pickup date (no return date), passengers, vehicle. No driver stay or meals; toll tax and parking are paid by the customer (box ticked by default). WhatsApp message, receipt, order and Deals all show "Drop (one way)".
- Deals (owner app): trip type Local / Out of Station / **Drop**. A drop has ONE price for the whole trip (no days x rate).
- City list: `src/seo/data/drops.js` (`DROP_REGIONS`). Add a city there and run update.bat: it appears in the booking form and on /islamabad-drop-service.
- Pages: /islamabad-drop-service (all cities) and /drop/islamabad-to-<city> for 12 cities (Lahore, Murree, Nathia Gali, Abbottabad, Gujrat, Jhelum, Gujranwala, Galiyat, Peshawar, Faisalabad, Multan, Sialkot). Every route page also has a "One-way drop" block and a drop FAQ.
- Journey times on the pages are typical ranges written in drops.js: check them with your drivers and edit if needed.
- After deploy: submit the sitemap in Search Console, request indexing for /islamabad-drop-service and 3-4 city pages, and run `node scripts/indexnow.mjs` for Bing.
