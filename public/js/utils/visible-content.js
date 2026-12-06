// Some models put reasoning in tagged content rather than a separate field.
// Hold only a possible tag prefix; never accumulate or forward the hidden block.
export function createVisibleContentFilter() {
  let pending = '',
    hidden = '';
  const opening = ['<think>', '<analysis>'];
  return {
    push(text, final = false) {
      pending += text;
      let visible = '';
      while (pending) {
        if (hidden) {
          const closing = `</${hidden}>`;
          const index = pending.toLowerCase().indexOf(closing);
          if (index < 0) {
            pending = final ? '' : pending.slice(-(closing.length - 1));
            break;
          }
          pending = pending.slice(index + closing.length);
          hidden = '';
          continue;
        }
        const match = pending.match(/<(think|analysis)>/i);
        if (match) {
          visible += pending.slice(0, match.index);
          pending = pending.slice(match.index + match[0].length);
          hidden = match[1].toLowerCase();
          continue;
        }
        let keep = 0;
        for (const tag of opening)
          for (let length = 1; length < tag.length; length++) {
            if (pending.toLowerCase().endsWith(tag.slice(0, length))) keep = Math.max(keep, length);
          }
        visible += keep ? pending.slice(0, -keep) : pending;
        pending = keep && !final ? pending.slice(-keep) : '';
        break;
      }
      return visible;
    },
  };
}
