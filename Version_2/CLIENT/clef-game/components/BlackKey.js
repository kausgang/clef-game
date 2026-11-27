// // import React from "react";
// // import "./BlackKey.css";

// // const BlackKey = (props) => {
// //   return (
// //     <div id={props.datanote} className="key sharp" datanote={props.datanote}>
// //       <audio
// //         data-key={props.datanote}
// //         src={"MP3/" + props.datanote + ".mp3"}
// //       ></audio>
// //     </div>
// //   );
// // };

// // export default BlackKey;


// "use client";

// import React, { useState, useRef } from "react";

// import "./BlackKey.css";

// const BlackKey = ({ datanote }) => {
//   const keyValue = useRef(null);

// const [pressed, setPressed] = useState(false);
  
//   const audioRef = useRef(null);

//   const playSound = () => {
//     if (audioRef.current) {
//       audioRef.current.currentTime = 0; // allows rapid repeated clicks
//       audioRef.current.play();

      
//     setPressed(true);

//     setTimeout(() => {
//       setPressed(false);
//     }, 100);

//     }
//   };


//   return (
//     <div
//       id={datanote}
//       // className="key sharp"
//       className={`key ${pressed ? "sharp active" : "sharp"}`}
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

// export default BlackKey;







"use client";

import React, { useState, useRef, useEffect } from "react";
import "./BlackKey.css";

const BlackKey = ({ datanote }) => {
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

    // Allows repeated fast clicks without cutting off previous note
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
      className={`key sharp ${pressed ? "active" : ""}`}
      datanote={datanote}
      onClick={playSound}
    />
  );
};

export default BlackKey;