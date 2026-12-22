import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Config from 'resource:///org/gnome/shell/misc/config.js';

// St.BoxLayout:vertical was deprecated in GNOME 48 and removed in GNOME 51
// in favour of St.BoxLayout:orientation. The orientation property does not
// exist before 48, so pick the API that the running shell actually has.
const SHELL_MAJOR = Number.parseInt(Config.PACKAGE_VERSION, 10);

export function verticalBoxLayoutParams(params = {}) {
  return {
    ...params,
    ...(SHELL_MAJOR >= 48
      ? { orientation: Clutter.Orientation.VERTICAL }
      : { vertical: true }),
  };
}

export function createVerticalBoxLayout(params = {}) {
  return new St.BoxLayout(verticalBoxLayoutParams(params));
}
