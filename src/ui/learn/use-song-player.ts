import { useCallback, useState } from 'react';
import { folkSong, folkSongMusical } from '@/content/folk-songs';
import { usePlayer } from '@/ui/session/use-player';

/** Spielt gemeinfreie Liedanfänge (Eselsbrücken) und merkt sich, welches gerade klingt. */
export function useSongPlayer() {
  const player = usePlayer();
  const [playingId, setPlayingId] = useState<string | null>(null);

  const play = useCallback(
    (songId: string) => {
      const song = folkSong(songId);
      if (!song) return;
      if (playingId === songId && player.playing) {
        player.stop();
        setPlayingId(null);
        return;
      }
      const handle = player.play(folkSongMusical(song), { voice: 'piano', tempo: song.tempo });
      if (!handle) return;
      setPlayingId(songId);
      void handle.finished.then(() => {
        setPlayingId((current) => (current === songId ? null : current));
      });
    },
    [player, playingId],
  );

  return { play, playingId: player.playing ? playingId : null, stop: player.stop };
}
