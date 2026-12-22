import GObject from 'gi://GObject';
import St from 'gi://St';

import * as SourceClient from '../api/sourceClient.js';
import * as CryptoUtil from '../utils/cryptoUtil.js';
import { createVerticalBoxLayout } from '../utils/uiUtil.js';
import * as Settings from '../settings.js';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import { AddCoinSourceBoxLayout } from './addCoinSourceBoxLayout.js';

export let AddCoinMenuItem = GObject.registerClass(
  class AddCoinMenuItem extends PopupMenu.PopupBaseMenuItem {
    constructor(panelMenu, Me) {
      super({
        reactive: false,
        can_focus: false,
      });
      this.panelMenu = panelMenu;
      this.current_exchange = SourceClient.get_exchange();
      this.Me = Me;

      let vbox = createVerticalBoxLayout({
        style_class: 'add-coin-vbox',
        x_expand: true,
      });

      this.add_child(vbox);

      let sourceBoxLayout = new AddCoinSourceBoxLayout(this);
      this._sourceBox = sourceBoxLayout;
      vbox.add_child(sourceBoxLayout);

      let hbox = new St.BoxLayout({ x_expand: true });
      vbox.add_child(hbox);

      this.coinSymbol = new St.Entry({
        name: 'symbol',
        hint_text: 'e.g., BTC/USDT',
        can_focus: true,
        x_expand: true,
        style_class: 'crypto-input',
      });
      hbox.add_child(this.coinSymbol);

      this.coinTitle = new St.Entry({
        name: 'title',
        hint_text: 'Label (optional)',
        can_focus: true,
        x_expand: true,
        style_class: 'crypto-input',
      });
      hbox.add_child(this.coinTitle);

      this.saveIcon = new St.Icon({
        icon_name: 'list-add-symbolic',
        style_class: 'popup-menu-icon',
      });
      let addBtn = new St.Button({
        child: this.saveIcon,
        style_class: 'crypto-input btn',
      });
      addBtn.connect(
        'clicked',
        () => this._addCoin().catch(console.error)
      );
      hbox.add_child(addBtn);
    }

    async _addCoin() {
      let symbolText = this.coinSymbol.text.trim().toUpperCase();
      let titleText = this.coinTitle.text.trim();

      const parts = symbolText.split('/').map((p) => p.trim());
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        Main.notifyError('Crypto Tracker', 'Please enter a valid pair with a slash (e.g., BTC/USDT)');
        return;
      }
      symbolText = parts.join('/');

      let coingecko_id = '';
      if (this.current_exchange === SourceClient.exchanges.coingecko) {
        try {
          coingecko_id = await CryptoUtil.coingecko_symbol_to_id(
            parts[0],
            this.Me
          );
        } catch (error) {
          console.log(error);
        }
      }

      // A title-only edit must not change which CoinGecko coin is
      // priced: when the symbol is unchanged, keep the stored id
      // instead of trusting a fresh lookup (which can miss, and picks
      // the first match among duplicate symbols).
      if (
        this.editing_id &&
        this.current_exchange === SourceClient.exchanges.coingecko &&
        symbolText ===
          String(this.editing_symbol || '')
            .toUpperCase()
            .split('/')
            .map((p) => p.trim())
            .join('/')
      ) {
        // Only override with a stored id when one exists; otherwise
        // (e.g. switched to CoinGecko during this edit, where the
        // original coin has no CoinGecko id) keep the fresh lookup.
        coingecko_id = this.editing_coingecko_id || coingecko_id;
      }

      let coin = {
        id: this.editing_id || `${CryptoUtil.createUUID()}`,
        symbol: `${symbolText}`,
        active: this.editing_id ? (this.editing_active || false) : true,
        title: `${titleText}`,
        exchange: `${this.current_exchange}`,
        coingecko_id,
      };

      try {
        let result = false;
        if (this.editing_id) {
          result = Settings.updateCoin(coin);
          if (result) {
            this.editing_id = null; // reset after edit
            this.editing_active = false;
            this.editing_symbol = null;
            this.editing_coingecko_id = null;
            // Restore the selector to the global default so the next
            // added coin does not silently inherit the edited coin's
            // exchange (an explicit source-button click during editing
            // already persisted that choice as the global default).
            this.current_exchange = SourceClient.get_exchange();
            this._sourceBox?.syncExchange(this.current_exchange);
          }
        } else {
          result = Settings.addCoin(coin);
        }

        if (result) {
          this.panelMenu._buildCoinsSection();
        } else {
          Main.notifyError(
            'Crypto Tracker',
            `${coin.symbol} already exists on ${coin.exchange}.`
          );
          return;
        }
      } catch (error) {
        console.error(error);
        Main.notifyError('Crypto Tracker', 'Could not save the coin.');
        return;
      }

      this.coinTitle.text = '';
      this.coinSymbol.text = '';
      if (this.saveIcon) {
        this.saveIcon.icon_name = 'list-add-symbolic';
      }
    }
  }
);
