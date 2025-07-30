import React from "react";
// include the metadata later

type StagingBarProps ={
    stagingVersion: number;
    path: number;
    release: number;
    lastBuild: string; // should be DateTime
};
const StagingBar = ({stagingVersion, path, release, lastBuild}:(StagingBarProps)) => {
    return (
 <div className= "staging-banner">
<i className="fas fa-exclamation-triangle icon-warning"></i>
    <span>
    Staging Version: {stagingVersion} | Path: {path} | Release: {release} | Last Build: {lastBuild}
    </span>
    </div>
);
};

export default StagingBar;
