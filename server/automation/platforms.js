import { getSharedSelectorRegistry } from '../selector-registry.js';
// Copyright (c) 2026 Mrinal. All rights reserved.
import { navigate, firstVisible, clickAny, dismissCookies, assertNoChallenge, pasteCaption, verifyCaption, waitForImages, preparedButton, uploadImages, finishPost, InterventionError, AccountMismatchError, ReadinessError, NetworkError, waitUntilReady } from './utils.js';
import { setupErrors } from '../config.js';
import { checkWhatsAppLogin, prepareWhatsApp } from './whatsapp.js';
import { telegramWebUrl } from '../../shared/telegram.js';
import { checkTelegramLogin, prepareTelegram } from './telegram.js';
import { publicationBaseline, confirmPublication } from './publication.js';
import { prepareXSubmit } from './x-submit.js';
import { recoverablePage } from './recoverable-page.js';
import { selectedMediaKind, prepareLinkedInVideo, prepareLinkedInDocument, prepareXVideo } from './media-posts.js';
import { prepareYouTubeUpload } from './youtube-upload.js';
import { uploadOrderedImages, verifyOrderedImages } from './ordered-images.js';

export function destinationUrl(id, config) {
  const p = config.platforms[id];
  if (id === 'linkedin') return p.companyPageUrl;
  if (id === 'x') return 'https://x.com/home';
  if (id === 'whatsapp') return 'https://web.whatsapp.com/';
  if (id === 'telegram') return telegramWebUrl(p.channelUrl);
  if (id.startsWith('youtube')) return p.channelId ? `https://www.youtube.com/channel/${p.channelId}/posts` : `https://www.youtube.com/@${p.handle}`;
  throw new Error(`Unsupported destination: ${id}`);
}

const X_RESERVED_PATHS = new Set(['home', 'explore', 'notifications', 'messages', 'i', 'compose', 'settings', 'search', 'login', 'logout', 'signup', 'tos', 'privacy', 'jobs', 'bookmarks', 'lists', 'communities', 'premium', 'follow', 'chat', 'calls', 'grok', 'history']);
function parseXHandleFromHref(href, baseUrl) {
  if (!href) return null;
  try {
    const match = new URL(href, baseUrl).pathname.match(/^\/([A-Za-z0-9_]{1,15})\/?$/);
    if (match && !X_RESERVED_PATHS.has(match[1].toLowerCase())) return match[1];
  } catch { /* ignore malformed href */ }
  return null;
}

export async function readXAccount(page, timeout = 60000) {
  return waitUntilReady(page, async () => {
    // 1. Profile link by data-testid, aria-label, or visible text "Profile" (new X UI)
    for (const locator of [
      page.getByTestId('AppTabBar_Profile_Link'),
      page.getByRole('link', { name: /^Profile$/i }),
      page.locator('a[data-testid="AppTabBar_Profile_Link"], nav a[aria-label="Profile"], header a[aria-label="Profile"]')
    ]) {
      const first = locator.first();
      if (await first.count().catch(() => 0)) {
        const handle = parseXHandleFromHref(await first.getAttribute('href').catch(() => null), page.url());
        if (handle) return handle;
      }
    }
    // 2. Legacy Account switcher button
    const account = page.getByTestId('SideNav_AccountSwitcher_Button').first();
    if (await account.count().catch(() => 0)) {
      const avatarTestId = await account.locator('[data-testid^="UserAvatar-Container-"]').first().getAttribute('data-testid').catch(() => null);
      const avatarMatch = avatarTestId?.match(/^UserAvatar-Container-([A-Za-z0-9_]{1,15})$/);
      if (avatarMatch) return avatarMatch[1];
      const text = `${await account.getAttribute('aria-label').catch(() => '') || ''} ${await account.textContent().catch(() => '') || ''}`;
      const textMatch = text.match(/@([A-Za-z0-9_]{1,15})\b/);
      if (textMatch) return textMatch[1];
    }
    // 3. New X UI left-sidebar DOM scan (Profile link href + bottom-left @handle badge)
    const domHandle = await page.evaluate((reserved) => {
      const reservedSet = new Set(reserved);
      const leftBound = window.innerWidth * 0.35;
      for (const a of document.querySelectorAll('a[href]')) {
        const r = a.getBoundingClientRect();
        if (!r.width || r.left > leftBound) continue;
        if (/^profile$/i.test((a.innerText || a.getAttribute('aria-label') || '').trim())) {
          const m = new URL(a.href, location.href).pathname.match(/^\/([A-Za-z0-9_]{1,15})\/?$/);
          if (m && !reservedSet.has(m[1].toLowerCase())) return m[1];
        }
      }
      for (const el of document.querySelectorAll('button, [role="button"], aside *, nav *, header *')) {
        const r = el.getBoundingClientRect();
        if (!r.width || r.left > leftBound || r.top < window.innerHeight * 0.5) continue;
        const m = (el.innerText || '').match(/(?:^|\s)@([A-Za-z0-9_]{1,15})(?:\s|$)/);
        if (m) return m[1];
      }
      const avatar = document.querySelector('[data-testid^="UserAvatar-Container-"]');
      const tid = avatar?.getAttribute('data-testid') || '';
      const am = tid.match(/^UserAvatar-Container-([A-Za-z0-9_]{1,15})$/);
      if (am) return am[1];
      const state = window.__INITIAL_STATE__;
      const uid = state?.session?.user_id;
      const screenName = uid && state?.entities?.users?.entities?.[uid]?.screen_name;
      return typeof screenName === 'string' && /^[A-Za-z0-9_]{1,15}$/.test(screenName) ? screenName : null;
    }, [...X_RESERVED_PATHS]).catch(() => null);
    if (domHandle) return domHandle;
  }, { timeout, message: 'X has not finished loading its account controls after 60 seconds. Your session may still be signed in; leave the worker tab open and try Check again.' });
}

export async function readYouTubeChannel(page, expected, timeout = 60000) {
  const metadata = await waitUntilReady(page, () => page.evaluate(() => {
    const data = window.ytInitialData?.metadata?.channelMetadataRenderer;
    if (!data?.externalId || !data.title) return null;
    const vanity = data.vanityChannelUrl || data.ownerUrls?.find(url => /\/@/.test(url));
    return vanity ? { id: data.externalId, name: data.title, handle: new URL(vanity).pathname.replace(/^\/@/, '').replace(/\/$/, '') } : null;
  }), { timeout, message: 'YouTube is still loading channel information. Leave the worker tab open and try Open & check again.' });
  if (!/^UC[\w-]{22}$/.test(metadata.id) || metadata.handle.toLowerCase() !== expected.handle.toLowerCase() || metadata.name !== expected.channelName || (expected.channelId && metadata.id !== expected.channelId)) throw new AccountMismatchError('The loaded YouTube channel does not match the configured name, handle, and channel ID. Check Connections before continuing.');
  return metadata;
}

async function verifyIdentity(page, id, config, maySwitch = true, step = async () => {}) {
  await assertNoChallenge(page);
  const p = config.platforms[id];
  if (id === 'x') {
    await step('Waiting for X account controls to finish loading…');
    const handle = await readXAccount(page);
    if (handle.toLowerCase() !== p.handle.toLowerCase()) throw new AccountMismatchError(`X is signed in as @${handle}; Connections expects @${p.handle}. Update the expected handle or switch accounts.`);
  } else if (id === 'linkedin') {
    const expectedPath = new URL(p.companyPageUrl).pathname.replace(/\/$/, '');
    if (!new URL(page.url()).pathname.startsWith(expectedPath)) throw new InterventionError('LinkedIn did not open the configured company admin page. Check your page-manager access.');
    await page.getByText(p.companyName, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
  } else if (id.startsWith('youtube')) {
    await step(`Waiting for YouTube · ${p.channelName}…`);
    await clickAny([page.locator('#avatar-btn'), page.getByRole('button', { name: /account menu|account photo|profile picture/i })], 60000);
    const menu = await firstVisible([page.locator('ytd-multi-page-menu-renderer'), page.locator('yt-multi-page-menu-renderer')], 60000);
    const { name, handle } = await waitUntilReady(page, async () => {
      const name = (await menu.locator('#account-name').textContent({ timeout: 1000 }))?.trim();
      const handle = (await menu.locator('#channel-handle').textContent({ timeout: 1000 }))?.trim().replace(/^@/, '');
      return name && handle ? { name, handle } : null;
    }, { message: 'YouTube’s account menu has not finished loading. Try Open & check again.' });
    if (name !== p.channelName || handle.toLowerCase() !== p.handle.toLowerCase()) {
      if (maySwitch) {
        try {
          await step(`Switching YouTube to ${p.channelName}…`);
          await menu.getByText('Switch account', { exact: true }).click();
          const account = page.getByRole('option').filter({ has: page.getByText(p.channelName, { exact: true }) }).filter({ has: page.getByText(`@${p.handle}`, { exact: true }) });
          await account.first().waitFor({ state: 'visible', timeout: 60000 });
          if (await account.count() !== 1) throw new Error('Ambiguous channel name');
          const navigation = page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame(), timeout: 30000 }).then(() => true).catch(() => false);
          const notice = page.getByRole('dialog').filter({ hasText: 'Your private activity, such as searching and watching videos would be attributed to your personal account' }).getByRole('button', { name: 'Got it', exact: true });
          const noticeReady = notice.waitFor({ state: 'visible', timeout: 30000 }).then(() => true).catch(() => false);
          await account.getByText(p.channelName, { exact: true }).click();
          await Promise.race([navigation, noticeReady]);
          if (await notice.isVisible().catch(() => false)) await notice.click();
          if (!await navigation) throw new Error('YouTube did not finish switching accounts within 30 seconds.');
          await page.waitForLoadState('domcontentloaded');
          await verifyIdentity(page, id, config, false, step);
          return;
        } catch (error) {
          await page.keyboard.press('Escape').catch(() => {});
          if (error instanceof InterventionError) throw error;
          throw new InterventionError(`Switch to "${p.channelName}" (@${p.handle}) in YouTube's account menu, then continue. The automatic account switch could not be verified. ${error.message.split('\n')[0]}`);
        }
      }
      await page.keyboard.press('Escape');
      throw new AccountMismatchError(`Active YouTube account is "${name}" (@${handle}). Switch to "${p.channelName}" (@${p.handle}) using YouTube's account menu, then continue.`);
    }
    await page.keyboard.press('Escape');
  }
}

export async function checkLogin({ page, id, config, step, requireEmpty, ai, ownedDraftRecovery, signal, reportRecovery }) {
  if (id === 'telegram') return checkTelegramLogin({ page, config, step, requireEmpty });
  if (id === 'whatsapp') return checkWhatsAppLogin({ page, config, step, requireEmpty, ai, ownedDraftRecovery, signal, reportRecovery });
  let discoveredId, discoveredHandle, detectedSettings;
  const resolved = structuredClone(config);
  try {
    if (id.startsWith('youtube') && (!resolved.platforms[id].handle || !resolved.platforms[id].channelName)) return { status: 'needs_setup', message: 'Add the YouTube channel name and handle in Connections. The channel ID will be detected automatically.' };
    await navigate(page, destinationUrl(id, resolved), step);
    await dismissCookies(page);
    if (id.startsWith('youtube')) {
      await step('Detecting the YouTube channel ID...');
      const metadata = await readYouTubeChannel(page, resolved.platforms[id]);
      discoveredId = metadata.id;
      if (!resolved.platforms[id].channelId) {
        resolved.platforms[id].channelId = discoveredId;
        detectedSettings = { channelId: discoveredId };
      }
    } else if (id === 'x') {
      await step('Waiting for X account controls to finish loading...');
      discoveredHandle = await readXAccount(page);
      if (!resolved.platforms.x.handle) {
        resolved.platforms.x.handle = discoveredHandle;
        detectedSettings = { handle: discoveredHandle };
      }
    }
    const missingSetup = setupErrors(resolved, [id]);
    if (missingSetup.length) return { status: 'needs_setup', message: missingSetup.join(' '), discoveredId, discoveredHandle, detectedSettings };
    await verifyIdentity(page, id, resolved, true, step);
    return { status: 'verified', message: id.startsWith('youtube') ? 'Channel identity verified. The worker switches to this channel automatically before its post.' : 'Account identity verified', discoveredId, discoveredHandle, detectedSettings };
  } catch (error) {
    const status = error instanceof AccountMismatchError ? 'wrong_account' : error instanceof ReadinessError ? 'loading_timeout' : error instanceof NetworkError ? 'network_error' : error instanceof InterventionError ? 'needs_login' : 'verification_failed';
    return { status, message: error instanceof InterventionError || error instanceof NetworkError ? error.message.replace(/then (?:choose )?continue\./gi, 'then click Open & check again.') : 'The account could not be verified. Check the expected account in Connections and the worker browser, then click Open & check again. This does not necessarily mean you are signed out.', discoveredId, discoveredHandle, detectedSettings };
  }
}

export async function automate(ctx) {
  const kind = selectedMediaKind(ctx);
  if (ctx.media?.some(media => (media.kind || 'image') !== kind)) throw new InterventionError('This destination contains mixed media types. Choose images, one video, or one PDF before continuing.');
  if (kind === 'document' && !['linkedin', 'whatsapp', 'telegram'].includes(ctx.id)) throw new InterventionError('This destination does not support PDF document uploads. Nothing was published.');
  if (ctx.page && ctx.navigationAI?.state().automatic) ctx = { ...ctx, page: recoverablePage(ctx.page, { ai: ctx.navigationAI, platform: ctx.id.startsWith('youtube') ? 'youtube' : ctx.id, signal: ctx.signal, step: ctx.step, reportRecovery: ctx.reportRecovery, canRecover: ctx.canRecoverNavigation }) };
  if (ctx.id === 'whatsapp') return prepareWhatsApp(ctx);
  if (ctx.id === 'telegram') return prepareTelegram(ctx);
  const { page, id, config, step, snapshot } = ctx;
  const url = id.startsWith('youtube') ? `https://www.youtube.com/channel/${config.platforms[id].channelId}/posts` : destinationUrl(id, config);
  await navigate(page, url, step);
  await dismissCookies(page);
  await verifyIdentity(page, id, config, true, step);
  if (id.startsWith('youtube')) {
    if (!page.url().includes(`/channel/${config.platforms[id].channelId}/posts`)) await navigate(page, url, step);
    await readYouTubeChannel(page, config.platforms[id]);
  }
  await snapshot('account-verified');
  if (kind === 'video') {
    if (id === 'linkedin') return prepareLinkedInVideo(ctx);
    if (id === 'x') return prepareXVideo(ctx);
    if (id.startsWith('youtube')) return prepareYouTubeUpload(ctx);
    throw new InterventionError('This destination does not support video uploads. Nothing was published.');
  }
  if (kind === 'document' && id === 'linkedin') return prepareLinkedInDocument(ctx);
  if (id === 'linkedin') return linkedin(ctx);
  if (id === 'x') return x(ctx);
  return youtube(ctx);
}

async function verifyTextOnlyComposer(composer, previews, name) {
  const hasPreview = await previews.evaluateAll(elements => elements.some(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'));
  const hasFiles = await composer.locator('input[type="file"]').evaluateAll(inputs => inputs.some(input => input.files?.length));
  if (hasPreview || hasFiles) throw new Error(`${name}: the text-only composer still has attached media. Remove it in the worker and retry preparation. Nothing was published.`);
}

async function linkedin(ctx) {
  const { page, files, caption, config, step, snapshot } = ctx;
  const expected = config.platforms.linkedin;
  let baseline = await publicationBaseline(page, 'linkedin', expected), publication;
  await step('Opening the company composer…');
  const entry = await firstVisible([page.getByRole('button', { name: /start a post|create a post/i }), page.getByRole('link', { name: /^create$/i }), page.getByRole('button', { name: /^create$/i })]);
  const createMenu = (await entry.innerText()).trim() === 'Create';
  await entry.click();
  if (createMenu) await page.getByRole('dialog', { name: 'Create', exact: true }).getByRole('link', { name: /^start a post/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Create post modal', exact: true });
  await dialog.waitFor({ state: 'visible', timeout: 30000 });
  await dialog.getByText(config.platforms.linkedin.companyName, { exact: true }).first().waitFor({ state: 'visible' });
  if (files.length) {
    const addMedia = dialog.getByRole('button', { name: /add media|add a photo|add photos|add an image/i });
    await uploadImages(page, files, step, { trigger: addMedia });
    const mediaDialog = page.getByRole('dialog', { name: 'Editor', exact: true });
    await waitForImages(page, mediaDialog.getByRole('img', { name: /^Preview of / }));
    if (files.length > 1) await waitForImages(page, mediaDialog.locator('img:not([alt^="Preview of "])'), files.length);
    await mediaDialog.getByRole('button', { name: 'Next', exact: true }).click();
    if (files.length === 1) await waitForImages(page, dialog.getByRole('img', { name: 'Image preview', exact: true }));
    else await waitForImages(page, dialog.locator('img[src^="data:image"],img[src^="blob:"]'), files.length);
    await snapshot('images-uploaded');
  }
  await step('Adding the caption…');
  const editor = dialog.getByRole('textbox', { name: 'Text editor for creating content', exact: true });
  await pasteCaption(page, editor, caption);
  await verifyCaption(editor, caption);
  const post = dialog.getByRole('button', { name: 'Post', exact: true });
  await preparedButton(page, post);
  const result = await finishPost({
    ...ctx,
    preflight: async () => {
      await verifyCaption(editor, caption);
      if (!files.length) await verifyTextOnlyComposer(dialog, dialog.locator('img[alt="Image preview"],img[alt^="Preview of "],img[src^="data:image"],img[src^="blob:"]'), 'LinkedIn');
      baseline = [...new Set([...baseline, ...await publicationBaseline(page, 'linkedin', expected)])];
    },
    publish: () => post.click(),
    verify: async () => { publication = await confirmPublication({ page, id: 'linkedin', expected, caption, baseline, imageCount: files.length, signal: ctx.signal }); }
  });
  await page.close().catch(() => {});
  return publication ? { status: result, publication } : result;
}

async function locateXComposer(page) {
  const registry = getSharedSelectorRegistry();
  const editorSelector = '[data-testid="tweetTextarea_0"], [role="textbox"][contenteditable="true"], [contenteditable="true"], textarea';
  const customComposer = await registry.getSlotLocators(page, 'x', 'composer');
  const dialog = await firstVisible([
    ...customComposer.map(loc => loc.last()),
    page.getByRole('dialog').filter({ has: page.getByTestId('tweetTextarea_0') }).last(),
    page.locator('[role="dialog"], [aria-modal="true"]').filter({ has: page.locator(editorSelector) }).last()
  ], 60000);
  const customCaption = await registry.getSlotLocators(dialog, 'x', 'caption');
  const editor = await firstVisible([
    ...customCaption,
    dialog.getByTestId('tweetTextarea_0'),
    dialog.getByRole('textbox'),
    dialog.locator('[contenteditable="true"]'),
    dialog.locator('textarea')
  ], 30000);
  const customPost = await registry.getSlotLocators(dialog, 'x', 'postButton');
  const post = await firstVisible([
    ...customPost,
    dialog.getByTestId('tweetButton'),
    dialog.getByRole('button', { name: /^Post$/i })
  ], 30000);
  const attachments = dialog.locator('[data-testid="attachments"] img, img[src^="blob:"], img[src^="data:image"], img[src*="pbs.twimg.com/media"]');
  const fileInput = (await dialog.locator('input[type="file"][accept*="image"]').count())
    ? dialog.locator('input[type="file"][accept*="image"]').first()
    : dialog.locator('input[type="file"]').first();
  return { dialog, editor, post, attachments, fileInput };
}

async function x(ctx) {
  const { page, files, caption, step, snapshot } = ctx;
  let imageOrder;
  await navigate(page, 'https://x.com/compose/post', step);
  await assertNoChallenge(page);
  const { dialog, editor, post, attachments, fileInput } = await locateXComposer(page);
  if (files.length) {
    if (files.length > 1) imageOrder = await uploadOrderedImages(page, files, step, { input: fileInput, images: attachments, label: 'X', signal: ctx.signal });
    else await uploadImages(page, files, step, { input: fileInput });
    await waitForImages(page, attachments, files.length);
    await snapshot('images-uploaded');
  }
  await step('Adding the caption…');
  await pasteCaption(page, editor, caption);
  await verifyCaption(editor, caption);
  let submission;
  const result = await finishPost({
    ...ctx,
    preflight: async () => {
      await verifyCaption(editor, caption);
      if (imageOrder) await verifyOrderedImages(page, attachments, imageOrder.sources, imageOrder.evidence, { label: 'X' });
      else if (files.length) await waitForImages(page, attachments, files.length);
      else await verifyTextOnlyComposer(dialog, attachments, 'X');
      submission = await prepareXSubmit(page, dialog, post);
    },
    publish: () => submission.publish(),
    verify: () => page.getByText(/your post was sent/i).waitFor({ timeout: 30000 })
  });
  await page.close().catch(() => {});
  return result;
}

async function youtube(ctx) {
  const { page, files, caption, step, snapshot } = ctx;
  let imageOrder;
  const expected = ctx.config.platforms[ctx.id];
  let baseline = await publicationBaseline(page, ctx.id, expected), publication;
  await step('Opening the community composer…');
  const entry = await firstVisible([page.locator('ytd-backstage-post-dialog-renderer #contenteditable-root[contenteditable="true"]').filter({ visible: true }), page.getByText('Post an update to your fans', { exact: false }), page.getByRole('button', { name: /^create a post$|^create post$/i }), page.locator('#placeholder-area')]);
  await entry.click();
  const composer = page.locator('ytd-backstage-post-dialog-renderer').filter({ has: page.locator('#contenteditable-root[contenteditable="true"]').filter({ visible: true }) });
  await composer.getByText(ctx.config.platforms[ctx.id].channelName, { exact: true }).first().waitFor({ state: 'visible' });
  if (files.length) {
    await composer.getByRole('button', { name: 'Add an image', exact: true }).click();
    const media = composer.locator('ytd-backstage-multi-image-select-renderer');
    if (files.length > 1) imageOrder = await uploadOrderedImages(page, files, step, { input: media.locator('input[type="file"][multiple]'), appendInput: media.locator('#add-image-button-container input[type="file"]'), images: media.locator('ytd-backstage-multi-image-thumbnail-renderer img'), label: 'YouTube', signal: ctx.signal });
    else await uploadImages(page, files, step, { input: media.locator('input[type="file"][multiple]') });
    await waitForImages(page, media.locator('img'), files.length);
    await snapshot('images-uploaded', composer);
  }
  await step('Adding the caption…');
  const editor = composer.locator('#contenteditable-root[contenteditable="true"]').filter({ visible: true });
  await pasteCaption(page, editor, caption);
  await verifyCaption(editor, caption);
  const post = composer.getByRole('button', { name: 'Post', exact: true });
  await preparedButton(page, post);
  const result = await finishPost({
    ...ctx,
    preflight: async () => {
      await verifyCaption(editor, caption);
      if (imageOrder) await verifyOrderedImages(page, composer.locator('ytd-backstage-multi-image-thumbnail-renderer img'), imageOrder.sources, imageOrder.evidence, { label: 'YouTube' });
      if (!files.length) await verifyTextOnlyComposer(composer, composer.locator('ytd-backstage-multi-image-select-renderer img,ytd-backstage-image-renderer,ytd-post-multi-image-renderer'), 'YouTube');
      baseline = [...new Set([...baseline, ...await publicationBaseline(page, ctx.id, expected)])];
    },
    snapshot: label => snapshot(label, label === 'published' && publication ? page.locator('ytd-backstage-post-renderer').filter({ has: page.locator(`#published-time-text a[href*="${new URL(publication.postUrl).pathname}"]`) }) : composer),
    publish: () => post.click(),
    verify: async () => { publication = await confirmPublication({ page, id: ctx.id, expected, caption, baseline, imageCount: files.length }); }
  });
  await page.close().catch(() => {});
  return publication ? { status: result, publication } : result;
}
