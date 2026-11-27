// "use client";

// import React, { useState, useRef } from "react";
// import "./WhiteKey.css";
// import * as Tone from "tone";

// const WhiteKey = ({ datanote }) => {
//   const keyValue = useRef(null);

//   const [pressed, setPressed] = useState(false);

//   // const audioRef = useRef(null);

  



  
//   const audioRef = useRef(
//     typeof Audio !== "undefined"
//       ? new Audio(`/MP3/${datanote}.mp3`)
//       : null
//   );


//   const playSound = () => {

//     const audio = audioRef.current;

//     // if (audioRef.current) {
//     //   audioRef.current.currentTime = 0; // allows rapid repeated clicks
//     //   audioRef.current.play();

    
//     if (audio) {
//       audio.currentTime = 0;
//       audio.play();
//     }


      
//       setPressed(true);

//       setTimeout(() => {
//         setPressed(false);
//       }, 100);



//     }

  


//   return (
//     <div
//       id={datanote}
//       // className="key"
//       className={`key ${pressed ? "active" : ""}`}
//       datanote={datanote}
//       ref={keyValue}
//       onClick={playSound}
//     >
//       {/* <audio src={`/MP3/${datanote}.mp3`}></audio> */}


//  <audio
//         ref={audioRef}
//         src={`/MP3/${datanote}.mp3`}
//         preload="auto"
//       />

//     </div>
//   );
// };

// export default WhiteKey;

"use client";

import React, { useState, useRef, useEffect } from "react";
import "./WhiteKey.css";

const WhiteKey = ({ datanote }) => {
  const [pressed, setPressed] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = new Audio(`/MP3/${datanote}.mp3`);
    audio.preload = "auto";

    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [datanote]);

  const playSound = () => {
    const audio = audioRef.current;

    if (!audio) return;

    // Clone allows rapid repeated presses
    const clone = audio.cloneNode();

    clone.volume = 1.0;
    clone.play();

    setPressed(true);

    setTimeout(() => {
      setPressed(false);
    }, 100);
  };

  return (
    <div
      id={datanote}
      className={`key ${pressed ? "active" : ""}`}
      datanote={datanote}
      onClick={playSound}
    />
  );
};

export default WhiteKey;