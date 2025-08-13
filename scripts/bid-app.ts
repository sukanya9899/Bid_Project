import { chromium } from 'playwright';
import { getCredentials } from '../utils/readCredentials';
import fetch from 'node-fetch';

const { username, password, timeoutMin } = getCredentials();

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    args: ['--start-maximized'],
  });

  const context = await browser.newContext({
    viewport: null,
  });

  const page = await context.newPage();
  await page.goto('link_1');

  page.setDefaultTimeout(60000 * timeoutMin);

  await page.getByRole('textbox', { name: 'User' }).fill(String(username));
  await page.getByRole('textbox', { name: 'Password' }).fill(String(password));
  await page.getByRole('button', { name: 'Log On' }).click();

  const biddingPage = await context.newPage();
  await biddingPage.goto('link_2');
  await biddingPage.getByRole('button', { name: 'Show Search' }).click();
  await biddingPage.locator('[id="__xmlview0--ididUtclVCShipFromPlant-arrow"]').click();
  await biddingPage.getByText('WEST BENGAL CEMENT WORKS').click();
  await biddingPage.locator('xpath=//*[@id="__button1"]').click();

  biddingPage.setDefaultTimeout(60000 * timeoutMin);

await biddingPage.evaluate(`
  const ebidSpan = document.evaluate(
    "//span[normalize-space(text())='E-Bidding']",
    document,
    null,
    XPathResult.FIRST_ORDERED_NODE_TYPE,
    null
  ).singleNodeValue;

  if (ebidSpan) {
    ebidSpan.style.cursor = "pointer";
    ebidSpan.setAttribute("data-ebid-clicked", "false");
    ebidSpan.addEventListener("click", () => {
      ebidSpan.setAttribute("data-ebid-clicked", "true");
      console.log("E-Bidding clicked!");
    });
  }
`);

    await biddingPage.waitForFunction(`
    (() => {
      const tbody = document.querySelector('#__xmlview0--idUtclVCVendorAssignmentTable-tblBody');
      const noDataCell = document.querySelector('#__xmlview0--idUtclVCVendorAssignmentTable-nodata-text');
      const ebidSpan = document.evaluate(
        "//span[normalize-space(text())='E-Bidding']",
        document,
        null,
        XPathResult.FIRST_ORDERED_NODE_TYPE,
        null
      ).singleNodeValue;
      return tbody && !noDataCell && ebidSpan?.getAttribute("data-ebid-clicked") === "true";
    })()
  `, null, { timeout: 60000 * timeoutMin });

  const rows = await biddingPage.locator('xpath=//*[@id="__xmlview0--idUtclVCVendorAssignmentTable-tblBody"]/tr');
  const rowCount = await rows.count();
  console.log('rows = ', rowCount);

  const adjustedFreightValues: number[] = [];
  for (let i = 0; i < rowCount; i++) {
    const freightCell = await biddingPage.locator(`//*[@id="__text48-__xmlview0--idUtclVCVendorAssignmentTable-${i}"]`);
    const valueText = await freightCell.innerText();

    
    const numericValue = parseFloat(valueText.replace(/[^\d.]/g, ''));

    const adjusted = numericValue - 1;
    adjustedFreightValues.push(adjusted);
  }

  const freightString = adjustedFreightValues.join(', ');
  console.log('Bid Amount values:', freightString);
  
  console.log('start bidding now')

  for (let i = 0; i < adjustedFreightValues.length; i++) {
    const inputSelector = `//*[@id="__xmlview0--idBidAmount-__xmlview0--idUtclVCVendorAssignmentTable-${i}-inner"]`;
    const bidInput = biddingPage.locator(`xpath=${inputSelector}`);

    const timeout = timeoutMin * 60 * 1000; 
    const pollingInterval = 1000; 
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      if (await bidInput.isEnabled()) {
        await bidInput.fill(adjustedFreightValues[i].toString());
        break;
      }
      await biddingPage.waitForTimeout(pollingInterval);
    }
  }

  await biddingPage.getByRole('button', { name: 'Save' }).click();

  async function solveCaptcha(base64Image: string): Promise<string> {
  const apiUrl = 'https://api.apitruecaptcha.org/one/gettext';
  const body = {
    userid: 'enter_userid',
    apikey: 'enter_api_key',
    data: base64Image,
  };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Captcha API error: ${response.status} ${response.statusText}`);
  }

  const json = await response.json();
  if (!json.success) {
    throw new Error(`Captcha API failed: ${JSON.stringify(json)}`);
  }

  return json.result;
}

await biddingPage.waitForSelector('xpath=//*[@id="CaptchaImage"]', { timeout: 15000 });

  try {
    // Get captcha image src (base64)
    const captchaElement = await biddingPage.$('xpath=//*[@id="CaptchaImage"]');
    const src = await captchaElement?.getAttribute('src');

    if (!src || !src.startsWith('data:image')) {
      throw new Error('Captcha image src is not a base64 data URL or captcha did not appear');
    }

    console.log('Captcha image captured');

    // Solve captcha via API
    const captchaResult = await solveCaptcha(src);
    console.log('Captcha solved:', captchaResult);

    // Fill captcha input box
    await biddingPage.fill("xpath=//input[@placeholder='Enter Captcha']", captchaResult);

    // Click captcha submit button
    await biddingPage.click("xpath=//bdi[normalize-space(text())='Yes']");

    console.log('Captcha entered and submitted');
  } catch (err) {
    console.error('Error during captcha solving:', err);
  }

  await biddingPage.waitForTimeout(timeoutMin * 60 * 1000); 
  await browser.close();
})();