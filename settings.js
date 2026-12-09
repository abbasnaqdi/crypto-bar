import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

let _cachedSettings = null;

function _getSettings() {
  if (_cachedSettings) return _cachedSettings;
  let extensionObject = Extension.lookupByUUID('crypto@abbasnaqdi.com');
  _cachedSettings = extensionObject.getSettings();
  return _cachedSettings;
}

export function destroy() {
  _cachedSettings = null;
}

export let getCoins = function () {
  const settings = _getSettings();
  return _parseCoins(String(settings.get_string('coins'))).coins;
};

function _parseCoins(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.coins)) {
      // Drop corrupt entries and normalize the fields the rest of the code
      // assumes are strings, so one hand-edited dconf entry cannot crash
      // every later settings operation.
      const seenIds = new Set();
      parsed.coins = parsed.coins
        .filter((c) => c && typeof c === 'object' && !Array.isArray(c))
        .map((c) => {
          // Heal duplicate ids left by the old stamp-all setCoinId bug:
          // only the first occurrence keeps the id; later duplicates are
          // treated as id-less and get a fresh one on next load.
          let id = typeof c.id === 'string' ? c.id : '';
          if (id && seenIds.has(id)) id = '';
          if (id) seenIds.add(id);
          return {
            ...c,
            id,
            symbol: typeof c.symbol === 'string' ? c.symbol : '',
            exchange: typeof c.exchange === 'string' ? c.exchange : '',
            title: typeof c.title === 'string' ? c.title : '',
            coingecko_id:
              typeof c.coingecko_id === 'string' ? c.coingecko_id : '',
          };
        });
      return parsed;
    }
  } catch (e) {
    // fall through to a safe empty shape
  }
  return { coins: [] };
}

export let addCoin = function ({
  id,
  symbol,
  active,
  title,
  exchange,
  coingecko_id,
}) {
  const settings = _getSettings();

  let coin = {
    id,
    symbol: String(symbol || '').toUpperCase(),
    active,
    title,
    exchange,
    coingecko_id,
  };
  if (_checkIsDuplicate(coin)) return false;
  let coinObj = _parseCoins(String(settings.get_string('coins')));
  coinObj.coins.push(coin);

  settings.set_string('coins', JSON.stringify(coinObj));
  return true;
};

function _checkIsDuplicate(coin, ignoreId) {
  let coins = getCoins();
  for (const _coin of coins)
    if (
      _coin.id !== ignoreId &&
      String(coin.symbol || '').toUpperCase() ===
        String(_coin.symbol || '').toUpperCase() &&
      coin.exchange === _coin.exchange
    )
      return true;

  return false;
}

export let delCoin = function ({ id }) {
  const settings = _getSettings();

  let coinObj = _parseCoins(String(settings.get_string('coins')));
  let coins = coinObj.coins;

  let index = coins.findIndex((value) => {
    return value.id === id;
  });
  if (index !== -1) coins.splice(index, 1);

  settings.set_string('coins', JSON.stringify(coinObj));
};

export let setCoinId = function (coin) {
  const coins = getCoins();

  // Assign to the first matching id-less coin only. Stamping every match
  // would give distinct coins the same id (and desync the in-memory ids
  // the caller generated), breaking later id-based lookups.
  for (const _coin of coins) {
    if (_coin.symbol === coin.symbol && !_coin.id) {
      _coin.id = coin.id;
      break;
    }
  }

  setCoins(coins);
};

export let updateCoin = function (coin) {
  const coins = getCoins();

  if (_checkIsDuplicate(coin, coin.id)) return false;

  let found = false;
  for (const _coin of coins) {
    if (_coin.id === coin.id) {
      found = true;
      _coin.active = Boolean(coin.active);
      _coin.title = coin.title;
      _coin.symbol = String(coin.symbol || '').toUpperCase();
      _coin.exchange = coin.exchange;
      if (coin.coingecko_id !== undefined) _coin.coingecko_id = coin.coingecko_id;
    }
  }

  if (!found) return false;

  setCoins(coins);
  return true;
};

/**
 * @param  {[{}]} coins
 */
export let setCoins = function (coins) {
  const settings = _getSettings();

  let coinObj = _parseCoins(String(settings.get_string('coins')));
  coinObj.coins = coins;
  settings.set_string('coins', JSON.stringify(coinObj));
};

export let get_exchange = () => {
  const settings = _getSettings();
  return settings.get_string('exchange');
};

export let change_exchange = (ex) => {
  const settings = _getSettings();
  return settings.set_string('exchange', ex);
};

export let get_update_interval = () => {
  const settings = _getSettings();
  try {
    return settings.get_int('update-interval');
  } catch (e) {
    return 10;
  }
};

export let get_panel_position = () => {
  const settings = _getSettings();
  try {
    return settings.get_string('panel-position');
  } catch (e) {
    return 'right';
  }
};

export let get_panel_box_index = () => {
  const settings = _getSettings();
  try {
    return settings.get_int('panel-box-index');
  } catch (e) {
    return 0;
  }
};

export let get_font_size = () => {
  const settings = _getSettings();
  try {
    return settings.get_int('font-size');
  } catch (e) {
    return 0;
  }
};

export let get_panel_display_mode = () => {
  const settings = _getSettings();
  return settings.get_string('panel-display-mode');
};

export let get_ticker_interval = () => {
  const settings = _getSettings();
  return settings.get_int('ticker-interval');
};
