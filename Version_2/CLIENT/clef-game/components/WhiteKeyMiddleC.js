
"use client";

import React, { useState, useRef } from "react";



const WhiteKeyMiddleC = ({ datanote }) => {


    const keyValue = useRef(null);
  
    const [pressed, setPressed] = useState(false);
    
    
    const audioRef = useRef(null);
  
    const playSound = () => {
      if (audioRef.current) {
        audioRef.current.currentTime = 0; // allows rapid repeated clicks
        audioRef.current.play();

          setPressed(true);

  setTimeout(() => {
    setPressed(false);
  }, 100);


      }
    };
  


  return (

        <div
      id={datanote}
      // className="key middleC"
      className={`key ${pressed ? "active" : "middleC"}`}
      datanote={datanote}
      ref={keyValue}
      onClick={playSound}
    >
      
    {/* </div> */}
    {/* // <div id={props.datanote} className="key middleC" datanote={props.datanote}> */}
      {/* <span className="hints">C</span> */}
 <audio
        ref={audioRef}
        src={`/MP3/${datanote}.mp3`}
        preload="auto"
      />
    </div>
  );
};

export default WhiteKeyMiddleC;
