import * as Settings from '../settings.js';

import { BinanceClient } from './sources/binance.js';
import { CoingeckoClient } from './sources/coingecko.js';
import { CryptoClient } from './sources/crypto.js';
import { OkxClient } from './sources/okx.js';
import { NobitexClient } from './sources/nobitex.js';

export let current_exchange = '';

export const exchanges = {
  binance: 'Binance',
  coingecko: 'Coingecko',
  crypto: 'Crypto',
  okx: 'OKX',
  nobitex: 'Nobitex'
};

export var change_exchange = (exchange_name) => {
  current_exchange = exchange_name;
  Settings.change_exchange(exchange_name);
};

export function destroy() {
  // Module state survives disable/enable in GNOME Shell, so drop the
  // cached exchange; the next get_exchange() re-reads the setting.
  current_exchange = '';
}

export let get_exchange = () => {
  if (current_exchange !== '') return current_exchange;
  current_exchange = Settings.get_exchange();
  return current_exchange;
};

export let getPrice = async function (name, vol, exchange) {
  let result;

  switch (exchange) {
    case exchanges.binance:
      result = await BinanceClient._getPrice(name, vol);
      break;
    case exchanges.coingecko:
      result = await CoingeckoClient._getPrice(name, vol);
      break;
    case exchanges.crypto:
      result = await CryptoClient._getPrice(name, vol);
      break;
    case exchanges.okx:
      result = await OkxClient._getPrice(name, vol);
      break;
    case exchanges.nobitex:
      result = await NobitexClient._getPrice(name, vol);
      break;
    default:
      return { price: 'Error', change: NaN };
  }

  if (!result || typeof result !== 'object' || result.price === 'Error' || isNaN(Number(result.price))) {
    // NaN (not 0) so failed coins do not masquerade as genuine 0% movers
    // in the top panel or the by-change sort; consumers guard with
    // Number.isFinite and sink/render them as unknown.
    return { price: '...', change: NaN };
  }

  let { maximumFractionDigits, minimumFractionDigits } = _fractionDigits(result.price);

  const formattedPrice = Number(result.price).toLocaleString('en-US', {
    maximumFractionDigits,
    minimumFractionDigits,
  });

  return { price: formattedPrice, change: result.change };
};

export let getChartUrl = (symbol, exchange) => {
  switch (exchange) {
    case exchanges.binance:
      return BinanceClient._getChartUrl(symbol);

    case exchanges.coingecko:
      return CoingeckoClient._getChartUrl(symbol);

    case exchanges.crypto:
      return CryptoClient._getChartUrl(symbol);

    case exchanges.okx:
      return OkxClient._getChartUrl(symbol);

    case exchanges.nobitex:
      return NobitexClient._getChartUrl(symbol);

    default:
      return null;
  }
};

function _fractionDigits(price) {
  let maximumFractionDigits = 0;
  let minimumFractionDigits = 0;

  if (price < 1000 && price >= 100) {
    maximumFractionDigits = 1;
    minimumFractionDigits = 1;
  } else if (price < 100 && price >= 10) {
    maximumFractionDigits = 2;
    minimumFractionDigits = 2;
  } else if (price < 10 && price >= 1) {
    maximumFractionDigits = 3;
    minimumFractionDigits = 3;
  } else if (price < 1 && price >= 0.1) {
    maximumFractionDigits = 4;
    minimumFractionDigits = 4;
  } else if (price < 0.1 && price > 0) {
    // Show ~5 significant digits instead of a fixed 5 decimal places,
    // which rounded every price below 0.00001 to 0.00000.
    const digits = Math.min(
      20,
      Math.max(5, Math.ceil(-Math.log10(price)) + 4),
    );
    maximumFractionDigits = digits;
    minimumFractionDigits = digits;
  } else if (price <= 0) {
    maximumFractionDigits = 2;
    minimumFractionDigits = 2;
  }

  return { maximumFractionDigits, minimumFractionDigits };
}
