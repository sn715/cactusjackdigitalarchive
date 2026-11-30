import { useEffect, useState } from "react";

export const cipherCharacters = "X7#K@2%Q9&Z4*R1?";

/** Text that starts as cipher characters and decodes left to right. */
export function ScrambleText({
  text,
  delay = 0,
}: {
  text: string;
  delay?: number;
}) {
  const scramble = (revealed = 0, tick = 0) =>
    text
      .split("")
      .map((character, index) => {
        if (character === " ") return " ";
        if (index < revealed) return character;
        return cipherCharacters[
          (character.charCodeAt(0) + index * 5 + tick * 3) %
            cipherCharacters.length
        ];
      })
      .join("");

  const [displayText, setDisplayText] = useState(() => scramble());

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplayText(text);
      return;
    }

    let interval = 0;
    const timeout = window.setTimeout(() => {
      let step = 0;
      interval = window.setInterval(() => {
        step += 1;
        const revealed = Math.min(text.length, Math.floor(step / 2));
        setDisplayText(
          revealed === text.length
            ? text
            : scramble(revealed, step),
        );
        if (revealed === text.length) {
          window.clearInterval(interval);
        }
      }, 34);
    }, delay);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [delay, text]);

  return <span aria-hidden="true">{displayText}</span>;
}

