import React from 'react';
import { Composition } from 'remotion';
import { RobloxShort } from './RobloxShort';
import { EngineV2Showcase } from './EngineV2Showcase';
import { EpisodeData } from './engine/types';
import bakerEpisode from './episodes/baker_mage.json';

const episode = bakerEpisode as EpisodeData;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="RobloxShort"
        component={() => <RobloxShort episode={episode} />}
        durationInFrames={episode.durationInFrames}
        fps={episode.fps}
        width={episode.width}
        height={episode.height}
      />
      <Composition
        id="EngineV2Showcase"
        component={EngineV2Showcase}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
