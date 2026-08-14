import Soup from 'gi://Soup';
import GLib from 'gi://GLib';

let _sessionV3 = null;

const _decoder = new TextDecoder('utf-8');

export function get(url) {
  return get_soup_v3(url);
}

export function destroy() {
  if (_sessionV3) {
    _sessionV3.abort();
    _sessionV3 = null;
  }
}

function get_soup_v3(url) {
  return new Promise((resolve, reject) => {
    if (!_sessionV3) {
      _sessionV3 = new Soup.Session();
      _sessionV3.timeout = 15;
      _sessionV3.user_agent = 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
    }

    let message = Soup.Message.new('GET', url);

    _sessionV3.send_and_read_async(
      message,
      GLib.PRIORITY_DEFAULT,
      null,
      function (session, result) {
        let bytes = null;
        try {
          bytes = session.send_and_read_finish(result);
        } catch (e) {
          // If network is unreachable or timed out, finish() will throw an error.
        }

        if (message.status_code === 200 && bytes) {
          try {
            let response = _decoder.decode(bytes.get_data());

            resolve({
              code: message.status_code,
              body: response,
            });
          } catch (e) {
            resolve({
              code: message.status_code,
              body: null,
            });
          }
        } else {
          resolve({
            code: message.status_code,
            body: null,
          });
        }
      }
    );
  });
}
