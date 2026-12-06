/* Fictional sample postings. Companies, people and details are invented. */
(function (root) {
  const SAMPLES = [
    {
      id: 'analyst', label: 'Data Analyst (clear posting)',
      text: `Data Analyst
Northwind Outfitters · Denver, CO (Hybrid, 2 days in office) · Full-time

About us
Northwind Outfitters makes durable outdoor gear and sells it online and in 40 stores.

What you'll do
• Build and maintain dashboards in Tableau that the merchandising team uses every week
• Write SQL to pull sales and inventory data from our Snowflake warehouse
• Partner with store operations to answer questions about staffing and sales trends
• Present findings to stakeholders in clear, plain language
• Other duties as assigned

What you bring
• 2-4 years of experience in a data analyst or similar role
• Strong SQL skills and advanced Excel (pivot tables, lookups)
• Experience with Tableau or Power BI
• Attention to detail and strong written communication
• Bachelor's degree in a related field or equivalent experience

Nice to have
• Python (Pandas) for data cleaning
• Retail or e-commerce experience is a plus
• Familiarity with A/B testing

Pay and benefits
The pay range for this role is $68,000 - $82,000 per year, plus an annual bonus.
Medical, dental and vision insurance, 401(k) match, 20 days PTO and a gear discount.`,
    },
    {
      id: 'sales', label: 'Sales Rockstar (lots of flags)',
      text: `SALES ROCKSTAR WANTED!!!
Summit Peak Ventures

Are you a self-starter who wants to be your own boss? We are a fast-paced, high-pressure team that likes to work hard, play hard. We're like a family here!

Responsibilities:
- Close deals with small business owners
- Wear many hats and do whatever it takes to hit targets
- Must be available evenings and weekends

Requirements:
- Entry level, no degree needed
- 3+ years of experience in outside sales
- Thick skin and a hunger to win
- Valid driver's license and reliable vehicle

Compensation:
100% commission with unlimited earning potential. Top reps earn up to $250,000! Competitive pay, depending on experience.
New reps complete a one-week unpaid training period and purchase a starter kit ($199) before their first shift.
Unlimited PTO once you hit quota. This is a 1099 independent contractor role.
Interviews are held via Telegram.`,
    },
    {
      id: 'warehouse', label: 'Warehouse Associate (hourly)',
      text: `Warehouse Associate - 2nd Shift
Pinecrest Supply Co. | Columbus, OH | On-site | Full-time

Pay: $19.50 - $22.00 per hour, plus a $1.50/hr shift differential.

Job Duties
• Pick, pack and ship customer orders accurately using an RF scanner
• Load and unload trucks with a pallet jack or forklift
• Keep work areas clean and safe
• Count inventory and report damaged products

Qualifications
• High school diploma or GED preferred
• Able to lift up to 50 pounds and stand for a full shift
• 1+ year of warehouse experience preferred, but we will train the right person
• Forklift certification is a plus (we certify on site)
• Reliable, on time and a team player

Benefits
Weekly pay, health insurance after 30 days, paid holidays and paid training.`,
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = SAMPLES;
  root.DECODER_SAMPLES = SAMPLES;
})(typeof globalThis !== 'undefined' ? globalThis : this);
