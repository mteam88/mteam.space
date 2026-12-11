/* Everything on the page that's yours to write. Edit here, then `node build.mjs`. */
window.DotsContent = {
  // About, under "Now". Write it like a normal paragraph; it wraps itself.
  // A link is [words](url "CALLOUT"), where the callout is what the colored dots spell next to it.
  // One newline starts a new line; a blank line starts a new paragraph. Start a line with ~ (or - * •) for a list item.
  about: `
~ cofounder [Spire Labs](https://spire.dev "VISIT →") making markets and building trading infrastructure; try [BaiBai](https://baibai.cx "TRY IT →"), our prop amm.
~ experimenting with using agents to leverage my raw agency
~ hanging out at Ohio State
~ experience with MEV, markets, fundraising ($7m), leadership, and doing crazy things
~ child of God and heir to His kingdom -- [Psalm 73:25](https://biblia.com/bible/esv/psalm/73/25 "KING JESUS →")
`,

  links: [
    // [name, handle, url, callout]
    ['X', '@mteamisloading', 'https://x.com/mteamisloading', 'FOLLOW →'],
    ['LinkedIn', 'matthew-edelen', 'https://www.linkedin.com/in/matthew-edelen', 'CONNECT →'],
    ['GitHub', 'mteam88', 'https://github.com/mteam88', 'CODE →'],
    ['Telegram', '@mteam888', 'https://t.me/mteam888', 'DM →'],
  ],

  posts: [
    // [title, date, callout, slug override (only if the URL differs from the title)]
    ['My Workflow for Agentic Engineering in Crypto', 'Feb 2026', 'NEW!'],
    ['The Language of Value: Formally Expressing MEV Opportunities', 'Feb 2024', 'READ →'],
    ['Builder Censorship: ethereum’s rotten core', 'Sep 2023', 'READ →', "Builder Censorship:  ethereum's rotten core"],
    ['MEV isn’t as competitive as you think', 'May 2023', 'READ →', "MEV isn't as competitive as you think"],
  ],

  // the last line under Writing (shows when not every post fits on the page)
  allWriting: ['All writing', 'https://mteam.space/posts', 'ARCHIVE →'],
};
