// Supplemental, original questions. Keys reference FP513 objectives only.
const course=[
  {
    "title": "Markets & cash",
    "los": [
      {
        "id": "1.1.1",
        "name": "Intermediaries and dealers"
      },
      {
        "id": "1.2.1",
        "name": "New issues and secondary trading"
      },
      {
        "id": "1.3.1",
        "name": "Cash instruments"
      },
      {
        "id": "1.4.1",
        "name": "Gains, losses and dividends"
      }
    ]
  },
  {
    "title": "Fixed income",
    "los": [
      {
        "id": "2.1.1",
        "name": "Debt terms and risks"
      },
      {
        "id": "2.2.1",
        "name": "Convertible bonds"
      },
      {
        "id": "2.3.1",
        "name": "Matching bonds to liabilities"
      },
      {
        "id": "2.3.2",
        "name": "Investor needs and bond choice"
      },
      {
        "id": "2.4.1",
        "name": "Reading a yield curve"
      },
      {
        "id": "2.5.1",
        "name": "Preferred shares"
      }
    ]
  },
  {
    "title": "Equities & funds",
    "los": [
      {
        "id": "3.1.1",
        "name": "Common shares"
      },
      {
        "id": "3.2.1",
        "name": "Stock distributions"
      },
      {
        "id": "3.3.1",
        "name": "Funds, trusts and managed accounts"
      },
      {
        "id": "3.4.1",
        "name": "ETFs and alternative funds"
      },
      {
        "id": "3.5.1",
        "name": "Average cost per share"
      },
      {
        "id": "3.6.1",
        "name": "Comparing funds"
      }
    ]
  },
  {
    "title": "Valuing securities",
    "los": [
      {
        "id": "4.1.1",
        "name": "Bond prices and rates"
      },
      {
        "id": "4.1.2",
        "name": "Duration and convexity"
      },
      {
        "id": "4.2.1",
        "name": "Three approaches to analysis"
      },
      {
        "id": "4.2.2",
        "name": "Leverage and equity value"
      },
      {
        "id": "4.3.1",
        "name": "Valuing future dividends"
      },
      {
        "id": "4.3.2",
        "name": "Using valuation ratios"
      }
    ]
  },
  {
    "title": "Alternatives",
    "los": [
      {
        "id": "5.1.1",
        "name": "Real estate"
      },
      {
        "id": "5.2.1",
        "name": "Option contracts"
      },
      {
        "id": "5.2.2",
        "name": "Hedging with options"
      },
      {
        "id": "5.3.1",
        "name": "Futures"
      },
      {
        "id": "5.4.1",
        "name": "Tangible assets"
      },
      {
        "id": "5.5.1",
        "name": "Foreign securities"
      },
      {
        "id": "5.5.2",
        "name": "Currency and return"
      }
    ]
  },
  {
    "title": "Portfolio risk",
    "los": [
      {
        "id": "6.1.1",
        "name": "Portfolio risk and return"
      },
      {
        "id": "6.1.2",
        "name": "Market and company risk"
      },
      {
        "id": "6.2.1",
        "name": "Portfolio beta"
      },
      {
        "id": "6.2.2",
        "name": "Standard deviation"
      },
      {
        "id": "6.2.3",
        "name": "Risk per unit of return"
      },
      {
        "id": "6.2.4",
        "name": "Correlation and portfolio risk"
      },
      {
        "id": "6.2.5",
        "name": "Explained variation"
      }
    ]
  },
  {
    "title": "Measuring returns",
    "los": [
      {
        "id": "7.1.1",
        "name": "Comparing returns"
      },
      {
        "id": "7.2.1",
        "name": "Risk-adjusted performance"
      },
      {
        "id": "7.3.1",
        "name": "Return indicators"
      },
      {
        "id": "7.4.1",
        "name": "Comparing bond yields"
      }
    ]
  },
  {
    "title": "Investment strategy",
    "los": [
      {
        "id": "8.1.1",
        "name": "The efficient frontier"
      },
      {
        "id": "8.2.1",
        "name": "Capital market and security market lines"
      },
      {
        "id": "8.3.1",
        "name": "Market efficiency"
      },
      {
        "id": "8.3.2",
        "name": "Competing market theories"
      },
      {
        "id": "8.4.1",
        "name": "Investment policy statements"
      },
      {
        "id": "8.5.1",
        "name": "Economic cycles"
      },
      {
        "id": "8.5.2",
        "name": "Choosing an allocation"
      },
      {
        "id": "8.6.1",
        "name": "Responding to a crisis"
      }
    ]
  },
  {
    "title": "Integrated case",
    "los": []
  }
];
const bank={
  "1.1.1": {
    "ask": "A securities firm sells a client a bond from its own trading inventory. In what capacity does the firm act?",
    "answers": [
      "Broker acting as agent",
      "Dealer acting as principal",
      "Custodian holding assets"
    ],
    "correct": 1,
    "why": "The firm owns the bond it sells. An agent would arrange a trade on someone else’s behalf.",
    "say": "The firm selling you this bond already owns it. We can compare its price with other quotes.",
    "source": "https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/broker-dealers"
  },
  "1.2.1": {
    "ask": "A company sells newly issued shares to fund a factory. A month later an investor resells those shares. Which sale raises money for the company?",
    "answers": [
      "Only the first sale",
      "Only the resale",
      "Both sales"
    ],
    "correct": 0,
    "why": "The issuer receives the proceeds in the primary market. The selling investor receives the proceeds of the secondary trade.",
    "say": "When you buy existing shares on an exchange, your money goes to the seller. The company raised its money when it issued them.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/primary-market"
  },
  "1.3.1": {
    "ask": "A client pays $9,875 for a 13-week Treasury bill with a $10,000 face value. What cash arrives at maturity, before tax?",
    "answers": [
      "$9,875",
      "$10,125",
      "$10,000"
    ],
    "correct": 2,
    "why": "Treasury pays the face value. The $125 difference between purchase and repayment is the interest earned.",
    "say": "You pay $9,875 now and receive $10,000 at maturity. That gap is your interest.",
    "source": "https://www.treasurydirect.gov/marketable-securities/treasury-bills/"
  },
  "1.4.1": {
    "ask": "A client sells stock purchased as an investment 14 months ago. Net proceeds are $8,100 and adjusted basis is $6,500. How is the gain generally classified for U.S. federal tax?",
    "answers": [
      "$8,100 long-term",
      "$1,600 long-term",
      "$1,600 short-term"
    ],
    "correct": 1,
    "why": "Subtract the $6,500 basis from $8,100 to get $1,600. The holding period exceeds one year, so the gain is generally long-term.",
    "say": "Of the $8,100 you receive, $1,600 is the gain. How long you held those shares affects how it’s taxed.",
    "source": "https://www.irs.gov/taxtopics/tc409"
  },
  "2.1.1": {
    "ask": "Rates fall and a company uses a contract provision to repay its 7% bond three years early. Which risk just occurred?",
    "answers": [
      "Default risk",
      "Liquidity risk",
      "Call risk"
    ],
    "correct": 2,
    "why": "The issuer exercised its right to retire the bond early. The investor may have to reinvest the proceeds at a lower rate.",
    "say": "The company can refinance when rates fall. You could get your money back sooner and lose those future 7% payments.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/investment-products/bonds-or-fixed-income-products/bonds"
  },
  "2.2.1": {
    "ask": "A $1,000 convertible bond trades at $1,140 and converts into 20 shares. At $54 per share, what is its conversion value?",
    "answers": [
      "$1,080",
      "$1,140",
      "$1,000"
    ],
    "correct": 0,
    "why": "The 20 shares are worth 20 × $54 = $1,080. The bond trades $60 above the value of the shares received on conversion.",
    "say": "If you traded the bond for shares today, those shares would be worth $1,080. The bond itself currently sells for $60 more.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/convertible-securities"
  },
  "2.3.1": {
    "ask": "A fixed $20,000 payment is due in exactly five years. Which Treasury STRIP matches it without an early sale or reinvestment? Ignore taxes.",
    "answers": [
      "$20,000 due in four years",
      "$20,000 due in five years",
      "$21,000 due in six years"
    ],
    "correct": 1,
    "why": "A STRIP makes a single payment at maturity. Matching both amount and date avoids another investment decision or an early sale.",
    "say": "We can line up a $20,000 payment with the bill so you know when the money is scheduled to arrive.",
    "source": "https://www.treasurydirect.gov/marketable-securities/strips/"
  },
  "2.3.2": {
    "ask": "A retiree wants the principal of a Treasury security to adjust with the Consumer Price Index. Which feature fits?",
    "answers": [
      "A floating interest rate",
      "A fixed coupon on fixed principal",
      "Inflation-adjusted principal on TIPS"
    ],
    "correct": 2,
    "why": "TIPS principal moves with inflation and deflation. The fixed coupon rate applies to that changing amount, so interest payments can change too.",
    "say": "As the cost-of-living index changes, the balance used to calculate your interest changes with it.",
    "source": "https://www.treasurydirect.gov/marketable-securities/tips/"
  },
  "2.4.1": {
    "ask": "Two-year Treasuries yield 4.6% and ten-year Treasuries yield 4.1%. How would you describe the 10-year minus 2-year spread?",
    "answers": [
      "−50 basis points, inverted",
      "+50 basis points, upward sloping",
      "−5 basis points, inverted"
    ],
    "correct": 0,
    "why": "4.1% − 4.6% = −0.5 percentage points, or −50 basis points. The shorter maturity yields more over this segment.",
    "say": "The two-year Treasury pays a higher yield today. When it matures, we’ll have to see what yields are available then.",
    "source": "https://fred.stlouisfed.org/blog/2018/10/the-data-behind-the-fear-of-yield-curve-inversions/"
  },
  "2.5.1": {
    "ask": "A company liquidates. Among its bondholders, preferred shareholders and common shareholders, who generally ranks second in line?",
    "answers": [
      "Bondholders",
      "Common shareholders",
      "Preferred shareholders"
    ],
    "correct": 2,
    "why": "Preferred shares have a higher claim than common shares. Creditors still have priority over both groups of owners.",
    "say": "Preferred shares put you ahead of common shareholders if the business closes, but lenders get paid first.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks"
  },
  "3.1.1": {
    "ask": "A client owns an ordinary voting share of common stock. Which right typically comes with it?",
    "answers": [
      "A vote in director elections",
      "A guaranteed annual dividend",
      "Repayment of face value at maturity"
    ],
    "correct": 0,
    "why": "Voting common shares give owners a voice in company decisions. Dividends depend on company action, and common stock has no scheduled repayment date.",
    "say": "You own a small part of the business and can help elect its board. Your dividend can change or stop.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks"
  },
  "3.2.1": {
    "ask": "A client owns 60 shares at $90 each before a 3-for-1 split. With no market move, what does the account show afterward?",
    "answers": [
      "60 shares at $30",
      "180 shares at $30",
      "180 shares at $90"
    ],
    "correct": 1,
    "why": "Multiply shares by three and divide the price by three. Both positions total $5,400.",
    "say": "You now have three times as many shares, each worth a third as much. Your stake in the company stays the same.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-split"
  },
  "3.3.1": {
    "ask": "A pooled investment makes a one-time offering, holds a largely fixed basket of bonds and has a stated end date. What is it most likely to be?",
    "answers": [
      "An actively managed open-end fund",
      "A separately managed account",
      "A unit investment trust"
    ],
    "correct": 2,
    "why": "A unit investment trust generally keeps its original portfolio until its scheduled end. Active managers can trade holdings, and a separately managed account is individual.",
    "say": "You buy a share of a preset basket. We can review what’s in it and when the trust is scheduled to end.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/unit-investment-trusts-uits"
  },
  "3.4.1": {
    "ask": "An ETF closes at $50.50 when its net asset value per share is $50. What does that price represent?",
    "answers": [
      "A 1% premium",
      "A 1% discount",
      "A 0.5% premium"
    ],
    "correct": 0,
    "why": "The price exceeds net asset value by $0.50. Divide $0.50 by $50 to get a 1% premium.",
    "say": "At that price, you’d pay $50.50 for a share whose underlying holdings are worth $50.",
    "source": "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-24"
  },
  "3.5.1": {
    "ask": "A client invests $600 in a fund at $20 a share, then $600 at $30. With no fees or distributions, what is the average cost per share?",
    "answers": [
      "$25",
      "$24",
      "$26"
    ],
    "correct": 1,
    "why": "The purchases add 30 shares and 20 shares. Divide $1,200 by 50 shares to get $24.",
    "say": "You bought more shares when the price was lower, so your average cost is below the midpoint of the two prices.",
    "source": "https://www.irs.gov/faqs/capital-gains-losses-and-sale-of-home/mutual-funds-costs-distributions-etc/mutual-funds-costs-distributions-etc-1"
  },
  "3.6.1": {
    "ask": "Two funds track the same index. Their expense ratios are 0.15% and 0.65%. On a $40,000 average balance, how much more does the second cost per year?",
    "answers": [
      "$260",
      "$60",
      "$200"
    ],
    "correct": 2,
    "why": "The difference is 0.50 percentage points. Multiply $40,000 by 0.005 to get $200 in additional annual operating expenses.",
    "say": "With the same average balance, you’d spend about $200 more each year in the second fund. Let’s check what you get for that cost.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/expense-ratio"
  },
  "4.1.1": {
    "ask": "A $1,000 bond pays a fixed 5% coupon. Just after a coupon payment, buyers require 7% with the same payment frequency. Where should it trade?",
    "answers": [
      "Above $1,000",
      "Below $1,000",
      "At $1,000"
    ],
    "correct": 1,
    "why": "The coupon falls short of the required yield. A discount gives the buyer an additional gain if the bond repays $1,000 at maturity.",
    "say": "Your interest checks stay the same. A buyer can earn more elsewhere, so they will pay less today.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/fixed-income-bond-valuation-prices-and-yields"
  },
  "4.1.2": {
    "ask": "Yields jump. Modified duration alone predicts a 6% loss on an option-free, fixed-rate bond. What does the convexity adjustment do?",
    "answers": [
      "Makes the loss smaller",
      "Leaves the loss at 6%",
      "Makes the loss larger"
    ],
    "correct": 0,
    "why": "This bond has positive convexity. Adding the curvature adjustment moves the price estimate up, which softens the estimated loss.",
    "say": "The rule of thumb slightly overstates the drop because the price follows a curve.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/yield-based-bond-convexity-and-portfolio-properties"
  },
  "4.2.1": {
    "ask": "An analyst studies price breakouts and trading volume to time a purchase. Which approach is this?",
    "answers": [
      "Modern portfolio theory",
      "Fundamental analysis",
      "Technical analysis"
    ],
    "correct": 2,
    "why": "Technical analysis looks for patterns in trading data. Fundamental analysis examines business value, while portfolio theory asks how investments work together.",
    "say": "The analyst is looking at how the stock trades. That alone cannot tell us what the business is worth.",
    "source": "https://www.fidelity.com/learning-center/trading-investing/technical-analysis/what-is-technical-analysis"
  },
  "4.2.2": {
    "ask": "A firm’s value falls from $10 million to $9 million. It has only common stock and $6 million of debt whose value stays fixed. What is the percentage decline in equity?",
    "answers": [
      "10%",
      "40%",
      "25%"
    ],
    "correct": 2,
    "why": "Equity falls from $4 million to $3 million after subtracting debt. The $1 million loss equals 25% of the original $4 million in equity.",
    "say": "The lenders’ claim stayed fixed, so shareholders absorbed the whole drop on a smaller starting amount.",
    "source": "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/valquestions/debttosubtract.htm"
  },
  "4.3.1": {
    "ask": "A company expects to pay $2.40 per share next year. Assume dividends grow 3% forever and investors require 9%. What is the Gordon model value?",
    "answers": [
      "$26.67",
      "$40.00",
      "$41.20"
    ],
    "correct": 1,
    "why": "Use next year’s dividend directly. Dividing $2.40 by (0.09 − 0.03) gives $40, and growing the dividend again would count one year twice.",
    "say": "At that growth rate and return target, the future checks are worth about $40 per share today.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/discounted-dividend-valuation"
  },
  "4.3.2": {
    "ask": "A stock trades at $72. It earned $4 per share over the last year and analysts expect $6 next year. What is its trailing P/E?",
    "answers": [
      "18×",
      "12×",
      "14.4×"
    ],
    "correct": 0,
    "why": "Trailing P/E uses the past year’s earnings. $72 ÷ $4 gives 18×, while using $6 would give the forward P/E.",
    "say": "For each dollar of last year’s profit, buyers are paying $18 today.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/price-earnings-pe-ratio"
  },
  "5.1.1": {
    "ask": "A rental property costs $1 million. Annual rents are $90,000, operating expenses are $30,000 and mortgage payments are $24,000. What is its cap rate?",
    "answers": [
      "6.0%",
      "3.6%",
      "9.0%"
    ],
    "correct": 0,
    "why": "Net operating income is $90,000 − $30,000 = $60,000 before mortgage payments. Divide by $1 million to get 6%.",
    "say": "The building earns six cents per dollar of price before financing costs.",
    "source": "https://rpc.cfainstitute.org/blogs/enterprising-investor/2023/the-nuts-and-bolts-of-the-private-commercial-real-estate-asset-class"
  },
  "5.2.1": {
    "ask": "A client owns a $45 strike call on a stock. What right does the contract give the client at expiration?",
    "answers": [
      "Sell shares at $45",
      "Buy shares at $45",
      "Buy shares at market price"
    ],
    "correct": 1,
    "why": "The call buyer can purchase shares at the strike price. The right to sell at the strike belongs to a put buyer.",
    "say": "You can choose to buy at $45, even if the stock goes higher.",
    "source": "https://syndication.finra.org/content/trading-options-understanding-assignment"
  },
  "5.2.2": {
    "ask": "A share costs $50 and a protective $45 put costs $2 per share. At expiration the stock is $30. Ignoring fees and dividends, what is the net loss per share?",
    "answers": [
      "$22",
      "$5",
      "$7"
    ],
    "correct": 2,
    "why": "The put lets the holder sell at $45. The $52 combined cost minus $45 recovered leaves a $7 loss.",
    "say": "The protection limits the stock loss to $5, and you paid another $2 for that protection.",
    "source": "https://www.optionseducation.org/strategies/all-strategies/protective-put-married-put"
  },
  "5.3.1": {
    "ask": "A grower expects to sell soybeans after harvest. Which futures position helps offset a fall in the selling price?",
    "answers": [
      "Sell soybean futures",
      "Buy and sell equal amounts of the same futures contract",
      "Buy and sell the same contract in equal amounts"
    ],
    "correct": 0,
    "why": "A short futures position gains when futures prices fall. The offset can be imperfect because the local crop price and futures price may move differently.",
    "say": "A lower crop price can be partly offset by a gain on the futures contract.",
    "source": "https://www.cmegroup.com/education/courses/hedging-with-grain-and-oilseed-futures-and-options/risk-management-for-sellers-of-commoditities/selling-futures-for-protection-against-falling-prices"
  },
  "5.4.1": {
    "ask": "A client buys gold bars for $10,000 and sells them for $10,500 a year later. Storage and insurance cost $200 at sale. Ignoring taxes and other costs, what is the net return?",
    "answers": [
      "7%",
      "5%",
      "3%"
    ],
    "correct": 2,
    "why": "The $500 price gain falls to $300 after carrying costs. Divide $300 by the original $10,000 to get 3%.",
    "say": "The metal rose 5%, but keeping it safe used two percentage points of that gain.",
    "source": "https://syndication.finra.org/content/investor-bulletin-10-things-ask-buying-physical-gold-silver-or-other-metals"
  },
  "5.5.1": {
    "ask": "A U.S. bank issues an American depositary receipt (ADR) for an overseas company. What does that receipt represent?",
    "answers": [
      "A deposit insured by the U.S. government",
      "An interest in the foreign company’s shares",
      "A share of the issuing U.S. bank"
    ],
    "correct": 1,
    "why": "An ADR can represent a fraction of a share, one share or several shares of the foreign company. The bank issues the receipt.",
    "say": "You own an interest in the overseas business through a security you can trade here.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/american-depositary-receipts-adrs"
  },
  "5.5.2": {
    "ask": "An unhedged stock rises 10% in euros. Each euro is worth 10% fewer dollars at sale. Ignoring dividends, fees and taxes, what is the dollar return?",
    "answers": [
      "0%",
      "−1%",
      "+1%"
    ],
    "correct": 1,
    "why": "Multiply the stock’s growth factor by the currency factor. $100 × 1.10 × 0.90 leaves $99, a 1% loss.",
    "say": "The currency drop applies to the full ending value, including your gain.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/currency-management-introduction"
  },
  "6.1.1": {
    "ask": "A portfolio holds 75% in a fund expected to earn 8% and 25% in one expected to earn 4%. What is its expected return?",
    "answers": [
      "6%",
      "7%",
      "12%"
    ],
    "correct": 1,
    "why": "Multiply each return by its share of the portfolio. The first fund contributes 6 percentage points and the second adds 1.",
    "say": "Because three of every four dollars are in the first fund, our estimate is closer to its return.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/portfolio-risk-return-part-1"
  },
  "6.1.2": {
    "ask": "Which risk can an investor reduce most directly by spreading money across unrelated companies?",
    "answers": [
      "A broad recession",
      "A marketwide rate shock",
      "A single company’s product recall"
    ],
    "correct": 2,
    "why": "A recall at one company is a firm-specific risk. An economy-wide shock can affect many holdings at once.",
    "say": "Spreading your money around limits the damage one business can do, though the whole market can still fall.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/portfolio-risk-return-part-2"
  },
  "6.2.1": {
    "ask": "A client holds 80% in a fund with beta 0.75 and 20% in one with beta 1.50, both versus the same index. What is the portfolio beta?",
    "answers": [
      "0.90",
      "1.125",
      "1.35"
    ],
    "correct": 0,
    "why": "Weight each beta by the dollars invested. The calculation is 0.80 × 0.75 + 0.20 × 1.50 = 0.90.",
    "say": "Most of your money is in the less market-sensitive fund, so the combined sensitivity is a little below the index’s.",
    "source": "https://pages.stern.nyu.edu/~adamodar/pdfiles/ovhds/ch4.pdf#page=59"
  },
  "6.2.2": {
    "ask": "A fund returned 2%, 6% and 10% over three years. What is the sample standard deviation of those annual returns?",
    "answers": [
      "3.27%",
      "4.00%",
      "8.00%"
    ],
    "correct": 1,
    "why": "The mean is 6%. In percentage points, the squared gaps total 16 + 0 + 16 = 32, so the sample standard deviation is √(32 ÷ 2) = 4.",
    "say": "Those three annual returns had a measured spread of four percentage points around their average.",
    "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/ch2/standevi.pdf#page=1"
  },
  "6.2.3": {
    "ask": "A fund’s mean annual return is 6% and its annual standard deviation is 9%. What is its coefficient of variation?",
    "answers": [
      "0.67",
      "3.00",
      "1.50"
    ],
    "correct": 2,
    "why": "Divide standard deviation by the positive mean return. Here 9% ÷ 6% = 1.50.",
    "say": "For every point of average return, we saw one and a half points of volatility.",
    "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/coefvari.htm"
  },
  "6.2.4": {
    "ask": "Two funds each have 10% volatility. In a 50/50 mix, which correlation produces the lowest portfolio volatility?",
    "answers": [
      "−0.50",
      "0.00",
      "+0.50"
    ],
    "correct": 0,
    "why": "Lower correlation reduces the covariance term. With these equal weights and volatilities, the three mixes have roughly 5%, 7.1% and 8.7% volatility, respectively.",
    "say": "These funds can soften each other’s swings when they tend to move in opposite directions.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/portfolio-risk-return-part-1"
  },
  "6.2.5": {
    "ask": "A fund’s returns have a correlation of 0.80 with an index. In a simple linear regression with an intercept, what is R²?",
    "answers": [
      "20%",
      "64%",
      "80%"
    ],
    "correct": 1,
    "why": "Square the correlation. The fitted line accounts for 0.80 × 0.80 = 64% of the variation in the fund’s returns over this sample.",
    "say": "The index explains about two-thirds of the fund’s ups and downs in the period we studied.",
    "source": "https://online.stat.psu.edu/stat200/Lesson12"
  },
  "7.1.1": {
    "ask": "A $100 investment gains 20% in year one and loses 20% in year two. With no cash flows, what is its cumulative return?",
    "answers": [
      "−4%",
      "0%",
      "+4%"
    ],
    "correct": 0,
    "why": "Compound the returns. The balance grows to $120, then loses $24 and ends at $96.",
    "say": "The loss came off a bigger balance, so the two percentages didn’t cancel.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/rates-and-returns"
  },
  "7.2.1": {
    "ask": "A fund’s mean annual return is 10%, its annual volatility is 12%, and the risk-free rate is a constant 4%. What is its Sharpe ratio?",
    "answers": [
      "0.83",
      "1.50",
      "0.50"
    ],
    "correct": 2,
    "why": "Subtract the risk-free rate before dividing by total volatility. The ratio is (10% − 4%) ÷ 12% = 0.50.",
    "say": "The fund earned half a point above the risk-free rate for each point of volatility.",
    "source": "https://openstax.org/books/principles-finance/pages/15-4-applications-in-performance-measurement"
  },
  "7.3.1": {
    "ask": "A stock pays $2 a year in dividends. Its price falls from $50 to $40 while the dividend stays fixed. What is the new dividend yield?",
    "answers": [
      "4%",
      "5%",
      "20%"
    ],
    "correct": 1,
    "why": "Divide annual dividends by today’s price. The yield rises to $2 ÷ $40 = 5% because the price fell.",
    "say": "That higher yield came from a lower share price. Each share still pays the same two dollars a year.",
    "source": "https://syndication.finra.org/content/defining-value-investment"
  },
  "7.4.1": {
    "ask": "A $1,000 face-value bond pays a 4% annual coupon and trades at $800. What is its current yield?",
    "answers": [
      "5%",
      "4%",
      "3.2%"
    ],
    "correct": 0,
    "why": "The bond pays $40 each year. Dividing $40 by the $800 market price gives 5%.",
    "say": "You’d pay $800 for $40 of yearly interest. Any gain or loss at maturity is a separate part of the return.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/current-yield"
  },
  "8.1.1": {
    "ask": "A mix offers 6% expected return at 10% volatility. Another feasible mix offers 7% at the same volatility. What can you conclude?",
    "answers": [
      "Both are efficient",
      "The second must be efficient",
      "The first is inefficient"
    ],
    "correct": 2,
    "why": "The first mix offers less expected return for the same risk. To place the second on the efficient frontier, you still need to compare it with the other feasible mixes.",
    "say": "We found a better projected return for the same level of risk. We still need to compare the other choices.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/portfolio-risk-return-part-1"
  },
  "8.2.1": {
    "ask": "An analyst wants to plot a single stock’s expected return against its beta under CAPM. Which line applies?",
    "answers": [
      "Capital market line",
      "Security market line",
      "Capital allocation line"
    ],
    "correct": 1,
    "why": "The security market line uses beta and applies to individual securities. The capital market line uses total volatility for efficient portfolios.",
    "say": "For that stock, we’re asking how much return would compensate us for its sensitivity to the market.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/portfolio-risk-return-part-2"
  },
  "8.3.1": {
    "ask": "Which is the weakest form of market efficiency that assumes prices already reflect the company’s newly published earnings report?",
    "answers": [
      "Semi-strong form",
      "Weak form",
      "Strong form"
    ],
    "correct": 0,
    "why": "Semi-strong efficiency includes all public information. Weak efficiency covers trading history, and strong efficiency goes further to include private information.",
    "say": "By the time we read a public report, the price may already reflect the news.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/market-efficiency"
  },
  "8.3.2": {
    "ask": "After several neighbors brag about gains, an investor copies them solely to fit in. Which approach focuses on that social pressure?",
    "answers": [
      "Fundamental analysis",
      "Technical analysis",
      "Behavioral finance"
    ],
    "correct": 2,
    "why": "Behavioral finance examines how beliefs, emotions and social influence shape decisions. Following the crowd can replace independent judgment.",
    "say": "What would make this investment fit your plan if none of your neighbors owned it?",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/market-efficiency"
  },
  "8.4.1": {
    "ask": "A client must withdraw $30,000 next month for tuition. Which part of the investment policy statement records the need for accessible cash?",
    "answers": [
      "Return objective",
      "Liquidity constraint",
      "Tax constraint"
    ],
    "correct": 1,
    "why": "Liquidity describes how much money must be available when a payment comes due. The amount and date let the advisor plan for the withdrawal.",
    "say": "Let’s make sure the tuition money will be available on the day you need it.",
    "source": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/basics-of-portfolio-planning-and-construction"
  },
  "8.5.1": {
    "ask": "A U.S. business-cycle timeline shows a peak in March and the following trough in October. Which phase covers April through October?",
    "answers": [
      "Contraction",
      "Expansion",
      "Recovery after the trough"
    ],
    "correct": 0,
    "why": "The NBER dates a contraction from the month following a peak through the trough month. Expansion begins the next month.",
    "say": "That timeline tells us when the economy shrank. Stock prices can turn at a different time.",
    "source": "https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions"
  },
  "8.5.2": {
    "ask": "A $100,000 portfolio drifted to 70% stocks and 30% bonds. How much must shift from stocks to bonds to restore a 60/40 target, ignoring costs and taxes?",
    "answers": [
      "$5,000",
      "$20,000",
      "$10,000"
    ],
    "correct": 2,
    "why": "The stock position is $70,000, versus a target of $60,000. Moving $10,000 restores both target weights.",
    "say": "We’re bringing the mix back to the balance of risk you chose.",
    "source": "https://www.investor.gov/introduction-investing/investing-basics/glossary/rebalancing"
  },
  "8.6.1": {
    "ask": "After a layoff, a household has $15,000 in emergency cash and a $3,000 monthly shortfall after benefits. How long can the reserve cover the gap if nothing changes?",
    "answers": [
      "Three months",
      "Five months",
      "Six months"
    ],
    "correct": 1,
    "why": "Divide the accessible reserve by the monthly cash shortfall. Here $15,000 ÷ $3,000 covers five months.",
    "say": "This gives us about five months to work with. Which expenses or benefits might change first?",
    "source": "https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/"
  }
};
const art="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 740 266\" preserveAspectRatio=\"xMaxYMid slice\" aria-hidden=\"true\" focusable=\"false\">\n<defs>\n<linearGradient id=\"coastSky\" x2=\"0\" y2=\"1\">\n<stop stop-color=\"#23459c\"/><stop offset=\".34\" stop-color=\"#608bcf\"/><stop offset=\".69\" stop-color=\"#e79592\"/><stop offset=\"1\" stop-color=\"#ffd39b\"/>\n<\/linearGradient>\n<radialGradient id=\"coastAmber\"><stop stop-color=\"#fef0a8\"/><stop offset=\".35\" stop-color=\"#ffbd69\"/><stop offset=\".68\" stop-color=\"#ff9777\" stop-opacity=\".50\"/><stop offset=\"1\" stop-color=\"#fbbbc1\" stop-opacity=\"0\"/><\/radialGradient>\n<linearGradient id=\"coastHorizon\" x2=\"0\" y2=\"1\"><stop stop-color=\"#7d91d4\"/><stop offset=\".32\" stop-color=\"#3e63b2\"/><stop offset=\".8\" stop-color=\"#1b387e\"/><stop offset=\"1\" stop-color=\"#13295f\"/><\/linearGradient>\n<linearGradient id=\"coastFade\"><stop stop-color=\"#0f2355\"/><stop offset=\".36\" stop-color=\"#152c6e\"/><stop offset=\".47\" stop-color=\"#192f74\" stop-opacity=\".96\"/><stop offset=\".54\" stop-color=\"#172e70\" stop-opacity=\".77\"/><stop offset=\".655\" stop-color=\"#182967\" stop-opacity=\"0\"/><\/linearGradient>\n<linearGradient id=\"coastSun\" x2=\"0\" y2=\"1\"><stop stop-color=\"#fff9cb\"/><stop offset=\".78\" stop-color=\"#ffda89\"/><stop offset=\"1\" stop-color=\"#ffad6c\"/><\/linearGradient>\n<linearGradient id=\"coastShine\" x2=\"0\" y2=\"1\"><stop stop-color=\"#ffe2af\" stop-opacity=\".86\"/><stop offset=\"1\" stop-color=\"#f79676\" stop-opacity=\"0\"/><\/linearGradient>\n<linearGradient id=\"coastLamp\" x2=\"1\" y2=\"0\"><stop stop-color=\"#fff9c9\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#ffeba6\" stop-opacity=\".75\"/><\/linearGradient>\n<linearGradient id=\"coastStripe\"><stop stop-color=\"#ff754b\"/><stop offset=\".52\" stop-color=\"#ff5436\"/><stop offset=\".55\" stop-color=\"#cb3841\"/><stop offset=\"1\" stop-color=\"#992342\"/><\/linearGradient>\n<linearGradient id=\"coastStone\"><stop stop-color=\"#fffce8\"/><stop offset=\".48\" stop-color=\"#ffeac4\"/><stop offset=\".52\" stop-color=\"#ebbda3\"/><stop offset=\".81\" stop-color=\"#e5aca0\"/><stop offset=\".83\" stop-color=\"#c88386\"/><stop offset=\"1\" stop-color=\"#af7386\"/><\/linearGradient>\n<path id=\"coastPine\" d=\"M-1 0v-12l-7 2 1-2-7 2 6-6-3 1 6-7-7 3 7-10-5 3 7-10-5 2 6-9-3 1 4-10-2 1 3-13 4 15-2-1 5 10-4-2 6 10-4-2 6 9-5-2 8 11-8-4 6 8-3-1 7 7-9-3 1 2-7-3V0Z\"/>\n<\/defs>\n<path fill=\"url(#coastSky)\" d=\"M0 0H740V175H0z\"/>\n<ellipse cx=\"541\" cy=\"123\" rx=\"191\" ry=\"146\" fill=\"url(#coastAmber)\"/>\n<path stroke=\"#e6eeff\" stroke-width=\"1.3\" opacity=\".55\" d=\"M416 55h1M296 59h1M283 67h1M351 69h1M259 76h1M271 11h1M238 55h1M455 61h1M355 5h1M454 87h1M328 85h1M202 87h1M407 35h1M204 30h1M532 82h1M411 42h1M415 36h1M524 14h1M487 61h1M307 77h1M229 51h1M257 58h1M314 26h1M408 29h1M249 26h1M372 68h1M496 24h1M413 25h1M267 78h1M483 84h1\"/>\n<g fill=\"#fff2e4\">\n<path opacity=\".26\" d=\"M621 34h119V15l-49 5-18 6-30 1-14 4-21 2zM455 41h88l-22-4-18-1-12-4-15-1-25 6-57 3z\"/>\n<path opacity=\".42\" d=\"M667 60h73V45l-18 4-25 2-13 5-34 2zM405 85h101l-13-2-18-1-16-7-19 3-67 4z\"/>\n<\/g>\n<circle cx=\"544\" cy=\"106\" r=\"51\" fill=\"url(#coastSun)\"/>\n<path fill=\"#ffd89b\" opacity=\".65\" d=\"M452 104h71l-24-4-6-3-17 2zM558 114h86l-10-4-26-2-13 2-16-1z\"/>\n<path stroke=\"#fffacd\" stroke-opacity=\"0.58\" stroke-width=\"0.8\" fill=\"none\" d=\"M494 123h3M532 104h3M421 121h3M402 125h18M496 89h18M532 128h10M426 128h2M540 103h14M525 102h2M463 117h14M524 89h18M540 104h18\"/>\n<path fill=\"#b56988\" d=\"M302 103l36-7 23 10 24-3 34 15 21-4 21 6 13-2 20 9 27 2 24 7 26-13 19-1 23-10 18 7 29-12 33 4 12-5 35 1v63H302z\"/>\n<path fill=\"#f1907d\" d=\"M395 124l24-6 21-4 21 6 13-2 20 9 26 2 26 7 25-13 19-1 23-10 11 3-35 13-7-2-29 15-73 8z\"/>\n<path fill=\"#806098\" d=\"M244 100l61-5 36 8 25 6 20 1 27 15 28 2 16 8 43 3 22 12 62 5 40-25 59-7 39-12 18 2v54H244z\"/>\n<path fill=\"#4b4e92\" d=\"M218 113l32-7 24-5 36 17 30-4 25 12 19-2 18 7 28 4 24 9 39 8 6 4h69l34-12 45-7 37-12 37-1 19-5 19 10v32H218z\"/>\n<path fill=\"#293e7c\" d=\"M0 135l250-8 32-9 11 9 35 3 17-2 26 6 23 13 24-1 38 9 5 6H0z\"/>\n<path fill=\"url(#coastHorizon)\" d=\"M0 158H740V266H0z\"/>\n<path fill=\"#ffcab0\" d=\"M302 158h418v1H302z\"/>\n<path fill=\"url(#coastShine)\" d=\"M506 159h84l17 88H479z\" opacity=\".58\"/>\n<path stroke=\"#c1edff\" stroke-opacity=\"0.6\" stroke-width=\"0.8\" fill=\"none\" d=\"M342 202h15M651 180h29M312 163h30M486 175h22M326 171h12M351 205h5M454 162h15M527 187h5M403 199h21M645 207h17M641 178h10M406 195h21M430 170h10M497 199h18M569 178h15M638 178h21M344 202h29M321 186h16M444 166h16M545 205h27M531 204h4M455 177h8M367 171h23M626 193h19M470 186h14M330 165h10M636 161h3M330 163h22M623 184h26M621 170h4M615 177h23M483 208h29M433 187h24M600 200h32M559 196h20M443 194h21M533 172h25M513 169h15M492 177h8M595 187h3M344 197h21M414 180h26M492 171h23M414 197h7M364 174h4M503 179h31M652 184h7M575 203h12M512 203h26M671 176h9M370 192h13M582 182h15M553 196h11M581 171h20M637 207h24M359 209h30M625 172h14M367 175h32M510 196h9M587 178h9M540 205h26M514 165h31M386 162h21M647 200h13M543 191h18M537 172h4M634 173h17M512 205h7M665 164h4M466 209h14\"/>\n<path stroke=\"#729ed6\" stroke-opacity=\"0.62\" stroke-width=\"1.3\" fill=\"none\" d=\"M445 212h44M412 190h23M408 231h29M410 260h19M418 239h29M318 199h34M310 193h17M480 198h21M576 185h18M397 197h20M341 241h39M504 222h50M393 184h33M389 199h18M299 229h18M494 238h43M635 209h44M606 207h39M578 239h27M466 204h18M553 201h49M507 203h51M563 205h22M445 189h35M518 259h33M578 212h38M530 251h39M522 249h30M549 240h34M481 224h38M421 203h22M468 258h17M390 248h20M558 261h39M579 210h21\"/>\n<path stroke=\"#0c2459\" stroke-opacity=\"0.62\" stroke-width=\"1.4\" fill=\"none\" d=\"M388 209h9M563 239h25M617 259h42M442 220h13M398 223h20M605 212h20M580 230h8M520 222h30M597 262h12M601 248h23M572 222h8M651 207h39M441 240h35M388 262h11M501 239h39M403 265h32M443 256h16M558 248h20M369 230h23M645 210h13M383 224h36M343 204h8M664 202h20M370 219h27M514 230h14M674 250h22M385 256h30M555 235h31M474 221h34M391 205h30M486 221h16M669 250h37M571 207h40M447 256h33M645 252h34\"/>\n<path stroke=\"#fff0ba\" stroke-opacity=\"0.92\" stroke-width=\"1.1\" fill=\"none\" d=\"M527 160h26M555 161h26M557 164h17M532 172h12M557 172h20M512 168h19M553 173h18M512 175h6M549 166h13M546 180h23M505 171h21M553 173h25M558 165h23M558 175h24M506 162h17M506 166h19M551 166h14M504 179h19M556 160h16M498 167h27M547 179h13M514 163h28M514 162h9M541 165h12\"/>\n<path stroke=\"#ffcb96\" stroke-opacity=\"0.84\" stroke-width=\"1.3\" fill=\"none\" d=\"M551 204h26M526 200h5M509 192h13M507 185h26M516 190h23M511 193h8M531 195h7M562 195h11M555 193h2M522 201h14M538 197h11M521 203h26M519 195h5M527 191h17M509 192h26M537 184h8M531 181h19M511 195h10M517 187h21M528 187h15M564 182h10M519 198h24M529 183h1\"/>\n<path stroke=\"#ffa881\" stroke-opacity=\"0.72\" stroke-width=\"1.6\" fill=\"none\" d=\"M572 229h9M538 241h11M538 233h27M520 220h9M499 225h23M512 237h12M526 213h16M511 243h24M513 224h4M569 241h4M518 237h9M503 234h29M542 242h16M546 237h11M562 210h27M556 240h10\"/>\n<path d=\"M465 59q5 0 8 5 2-6 8-6m-32 12q4-1 7 3 1-4 6-5m30-23q3 0 5 3 2-4 5-4m158 31q4-2 7 3 2-6 8-6\" stroke=\"#202f63\" stroke-linecap=\"round\" fill=\"none\" stroke-width=\"1.6\"/>\n<path d=\"M533 30l93 31v4l-99-8z\" fill=\"url(#coastLamp)\" opacity=\".43\"/>\n<g fill=\"#344275\"><use href=\"#coastPine\" transform=\"translate(652 151) scale(0.69)\"/><use href=\"#coastPine\" transform=\"translate(666 140) scale(0.73)\"/><use href=\"#coastPine\" transform=\"translate(680 143) scale(1.02)\"/><use href=\"#coastPine\" transform=\"translate(691 140) scale(0.78)\"/><use href=\"#coastPine\" transform=\"translate(702 142) scale(0.84)\"/><use href=\"#coastPine\" transform=\"translate(710 134) scale(1.18)\"/><use href=\"#coastPine\" transform=\"translate(720 134) scale(1.02)\"/><use href=\"#coastPine\" transform=\"translate(731 127) scale(0.92)\"/><use href=\"#coastPine\" transform=\"translate(739 126) scale(1.13)\"/><\/g>\n<g fill=\"#1b315d\"><use href=\"#coastPine\" transform=\"translate(567 166) scale(0.5)\"/><use href=\"#coastPine\" transform=\"translate(576 159) scale(0.58)\"/><use href=\"#coastPine\" transform=\"translate(582 159) scale(0.47)\"/><use href=\"#coastPine\" transform=\"translate(588 156) scale(0.39)\"/><use href=\"#coastPine\" transform=\"translate(597 153) scale(0.67)\"/><use href=\"#coastPine\" transform=\"translate(690 156) scale(0.67)\"/><use href=\"#coastPine\" transform=\"translate(704 157) scale(0.91)\"/><use href=\"#coastPine\" transform=\"translate(717 154) scale(1.09)\"/><use href=\"#coastPine\" transform=\"translate(734 149) scale(1.26)\"/><\/g>\n<path fill=\"#162c59\" d=\"M542 183l15-11 26-14 8-8 28-3 23 2 29-5 25 2 19-11 25-4v66l-149-1z\"/>\n<g>\n<path fill=\"url(#coastStone)\" d=\"M601 156l12-80h24l12 80z\"/>\n<path fill=\"url(#coastStripe)\" d=\"M610 94q15 2 30 0l2.3 16q-17 2-34.6 0zM605 128q20 2 40 0l2.2 15q-22 3-44.4 0z\"/>\n<path fill=\"#1a244a\" d=\"M620 158v-12a4.5 4.5 0 0 1 9 0v12zM622 84h4v7h-4zM621 114h5v9h-5zM608 73h34l-5 7h-24z\"/>\n<path fill=\"#ffd98b\" d=\"M622 115h2v5h-2zM623 85h2v4h-2z\"/>\n<path fill=\"#b13036\" d=\"M615 68V57h20v11z\"/>\n<path fill=\"#122749\" d=\"M612 68v-2h26v2zM612 57l13-11 13 11z\"/>\n<path fill=\"#f94e37\" d=\"M612 57l13-11-4 11z\"/>\n<path fill=\"#ffc95a\" d=\"M616 58h18v8h-18z\"/>\n<circle fill=\"#fffbcc\" r=\"4\" cx=\"624\" cy=\"62\"/>\n<path d=\"M620 57v10m9-10v10m-4-25v5m-18 27h36m-35-6h34m-33 0v6m5-6v6m6-6v6m5-6v6m5-6v6m6-6v6m5-6v6\" stroke=\"#11234e\" stroke-width=\"1.2\"/>\n<circle cx=\"625\" cy=\"42\" r=\"1.5\" fill=\"#ffcf77\"/>\n<path d=\"M652 149v-19l14-14 13 14v21z\" fill=\"#fff4ce\"/>\n<path d=\"M666 116h13l14 14v21h-14v-21z\" fill=\"#b85455\"/>\n<path d=\"M647 132l19-19h14l17 18h-19l-12-13-14 14z\" fill=\"#f65234\"/>\n<path d=\"M656 135h4v6h-4zm14 0h4v6h-4zm-7 3h5v12h-5zm0-13h4v4h-4z\" fill=\"#29355d\"/>\n<\/g>\n<path fill=\"#c15758\" d=\"M550 177l19-9 19-16 19-2 15-1 35 4 33-6 32-16 18 4v54z\"/>\n<path fill=\"#f89861\" d=\"M549 178l39-26 26-4 35 3-39 2-10 2-11 1-8 8z\"/>\n<path fill=\"#4e395f\" d=\"M528 193l23-17 26-6 16-9 18-4 23-2 24 4 36-15 23-1 23-14v71z\"/>\n<path fill=\"#232958\" d=\"M520 194l10-9 14-4 6-6 27-5-10 8 15-1 15-9 14-1 17-9 26 5 43-12 16-10 27-6v74z\"/>\n<path fill=\"#fa8861\" d=\"M520 194l9-9 14-5 6-6 26-4-14 4-11 3-5 5-13 4-5 6zM579 179l17-11 16-2-19 5-6 7z\"/>\n<path fill=\"#0e1c42\" d=\"M503 196l15-6 12 2 13-4h8l4-7 17-6-5 8 9-1 14-6 18 2 20-10 19 3 16-10 25-2 22-9 30-10v76l-63 5-54-11-36-2-29-9-18 1z\"/>\n<path fill=\"#785484\" d=\"M593 187l16-8 21-10-5 10-13 2-14 9zM556 182l13-5-9 9-9 2zM535 196l8-8 8 1-5 9z\"/>\n<path stroke=\"#b9d6fa\" stroke-width=\"1.1\" fill=\"none\" d=\"M493 197h22l7 3h32l9 2h17m-29 4h11m-18 3h50m-25 5h45m-98-11h11\"/>\n<g>\n<path d=\"M475 159v42m2-34 14 31\" stroke=\"#192a5d\" stroke-width=\"1.2\" fill=\"none\"/>\n<path fill=\"#ffd083\" d=\"M475 160l-9 3 9 2z\"/>\n<path d=\"M473 164L449 197h24z\" fill=\"#fff3d2\"/>\n<path d=\"M473 164l-9 33h9z\" fill=\"#ffcc91\"/>\n<path d=\"M478 175q5 11 5 22h9z\" fill=\"#fff3c8\"/>\n<path d=\"M444 199h52l-6 6h-38z\" fill=\"#111f48\"/>\n<path d=\"M444 199h38l-34 2z\" fill=\"#f48356\"/>\n<path d=\"M447 206h49m-45 3h38m-25 3h19m-27 2h14\" fill=\"none\" stroke=\"#ffcc8e\" stroke-width=\"1.2\"/>\n<\/g>\n<path fill=\"#0d1c42\" d=\"M485 266l35-9 33 3 43-11 21-11 22-3 31-23 21-6 20-32 29-6v98z\"/>\n<path d=\"M541 264l34-5 42-19 26-4 22-16-11 17 32-12-44 22-29 2-16 9z\" fill=\"#203877\"/>\n<g fill=\"#0b1a3b\"><use href=\"#coastPine\" transform=\"translate(655 235) scale(0.85)\"/><use href=\"#coastPine\" transform=\"translate(667 234) scale(0.66)\"/><use href=\"#coastPine\" transform=\"translate(681 226) scale(1.46)\"/><use href=\"#coastPine\" transform=\"translate(692 224) scale(0.93)\"/><use href=\"#coastPine\" transform=\"translate(716 212) scale(1.54)\"/><use href=\"#coastPine\" transform=\"translate(740 206) scale(2.1)\"/><\/g>\n<path d=\"M0 0h740v266H0z\" fill=\"url(#coastFade)\"/>\n<path d=\"M0 189Q130 156 243 211T432 222L495 266H0Z\" fill=\"#112452\" opacity=\".19\"/>\n<\/svg>";
