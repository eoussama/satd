/**
 * @description
 * A speedometer with the gear, the fuel and the engine, as text
 */
export const SPEEDOMETER_SHEET = `@name "Speedometer";

@palette Speedometer {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #FF7A45FF;
  $fuel: #F2C14EFF;
  $good: #58D093FF;
}

@group speedometer {
  @group dial {
    piece: radial 1;
    piece-place: 520 308.0278 100 124.4444;
    piece-screen: 1920 1080;
    piece-settings: "full" 64 "dots" 40 "thickness" 6 "color" $accent "background" $line "middle" $ground "text-kind" "none" "text" "60%" "text-color" #FFFFFFFF;

    speedo_dial_middle {
      part: "radial_middle";
      scope: player;
      text: "LD_BEAT:chit";
      position: 495 276.9167;
      text-size: 150 186.6666;
      color: $ground;
      font: 4;
    }

    speedo_dial_step_40 {
      part: "radial_step_40";
      scope: player;
      text: "LD_BEAT:chit";
      position: 559.2787 309.9237;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_39 {
      part: "radial_step_39";
      scope: player;
      text: "LD_BEAT:chit";
      position: 552.3485 311.9942;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_38 {
      part: "radial_step_38";
      scope: player;
      text: "LD_BEAT:chit";
      position: 545.7638 315.3884;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_37 {
      part: "radial_step_37";
      scope: player;
      text: "LD_BEAT:chit";
      position: 539.6869 320.0226;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_36 {
      part: "radial_step_36";
      scope: player;
      text: "LD_BEAT:chit";
      position: 534.2674 325.7828;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_35 {
      part: "radial_step_35";
      scope: player;
      text: "LD_BEAT:chit";
      position: 529.6387 332.5271;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_34 {
      part: "radial_step_34";
      scope: player;
      text: "LD_BEAT:chit";
      position: 525.9147 340.0895;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_33 {
      part: "radial_step_33";
      scope: player;
      text: "LD_BEAT:chit";
      position: 523.1873 348.2837;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_32 {
      part: "radial_step_32";
      scope: player;
      text: "LD_BEAT:chit";
      position: 521.5235 356.908;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_31 {
      part: "radial_step_31";
      scope: player;
      text: "LD_BEAT:chit";
      position: 520.9643 365.75;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_30 {
      part: "radial_step_30";
      scope: player;
      text: "LD_BEAT:chit";
      position: 521.5235 374.592;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_29 {
      part: "radial_step_29";
      scope: player;
      text: "LD_BEAT:chit";
      position: 523.1873 383.2163;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_28 {
      part: "radial_step_28";
      scope: player;
      text: "LD_BEAT:chit";
      position: 525.9147 391.4105;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_27 {
      part: "radial_step_27";
      scope: player;
      text: "LD_BEAT:chit";
      position: 529.6387 398.9729;
      text-size: 7.2321 9;
      color: $line;
      font: 4;
    }

    speedo_dial_step_26 {
      part: "radial_step_26";
      scope: player;
      text: "LD_BEAT:chit";
      position: 534.2674 405.7172;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_25 {
      part: "radial_step_25";
      scope: player;
      text: "LD_BEAT:chit";
      position: 539.6869 411.4774;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_24 {
      part: "radial_step_24";
      scope: player;
      text: "LD_BEAT:chit";
      position: 545.7638 416.1116;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_23 {
      part: "radial_step_23";
      scope: player;
      text: "LD_BEAT:chit";
      position: 552.3485 419.5058;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_22 {
      part: "radial_step_22";
      scope: player;
      text: "LD_BEAT:chit";
      position: 559.2787 421.5763;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_21 {
      part: "radial_step_21";
      scope: player;
      text: "LD_BEAT:chit";
      position: 566.3839 422.2722;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_20 {
      part: "radial_step_20";
      scope: player;
      text: "LD_BEAT:chit";
      position: 573.4891 421.5763;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_19 {
      part: "radial_step_19";
      scope: player;
      text: "LD_BEAT:chit";
      position: 580.4194 419.5058;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_18 {
      part: "radial_step_18";
      scope: player;
      text: "LD_BEAT:chit";
      position: 587.004 416.1116;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_17 {
      part: "radial_step_17";
      scope: player;
      text: "LD_BEAT:chit";
      position: 593.0809 411.4774;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_16 {
      part: "radial_step_16";
      scope: player;
      text: "LD_BEAT:chit";
      position: 598.5005 405.7172;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_15 {
      part: "radial_step_15";
      scope: player;
      text: "LD_BEAT:chit";
      position: 603.1292 398.9729;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_14 {
      part: "radial_step_14";
      scope: player;
      text: "LD_BEAT:chit";
      position: 606.8531 391.4105;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_13 {
      part: "radial_step_13";
      scope: player;
      text: "LD_BEAT:chit";
      position: 609.5806 383.2163;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_12 {
      part: "radial_step_12";
      scope: player;
      text: "LD_BEAT:chit";
      position: 611.2444 374.592;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_11 {
      part: "radial_step_11";
      scope: player;
      text: "LD_BEAT:chit";
      position: 611.8036 365.75;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_10 {
      part: "radial_step_10";
      scope: player;
      text: "LD_BEAT:chit";
      position: 611.2444 356.908;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_9 {
      part: "radial_step_9";
      scope: player;
      text: "LD_BEAT:chit";
      position: 609.5806 348.2837;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_8 {
      part: "radial_step_8";
      scope: player;
      text: "LD_BEAT:chit";
      position: 606.8531 340.0895;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_7 {
      part: "radial_step_7";
      scope: player;
      text: "LD_BEAT:chit";
      position: 603.1292 332.5271;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_6 {
      part: "radial_step_6";
      scope: player;
      text: "LD_BEAT:chit";
      position: 598.5005 325.7828;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_5 {
      part: "radial_step_5";
      scope: player;
      text: "LD_BEAT:chit";
      position: 593.0809 320.0226;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_4 {
      part: "radial_step_4";
      scope: player;
      text: "LD_BEAT:chit";
      position: 587.004 315.3884;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_3 {
      part: "radial_step_3";
      scope: player;
      text: "LD_BEAT:chit";
      position: 580.4194 311.9942;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_2 {
      part: "radial_step_2";
      scope: player;
      text: "LD_BEAT:chit";
      position: 573.4891 309.9237;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }

    speedo_dial_step_1 {
      part: "radial_step_1";
      scope: player;
      text: "LD_BEAT:chit";
      position: 566.3839 309.2278;
      text-size: 7.2321 9;
      color: $accent;
      font: 4;
    }
  }

  speedo_speed {
    scope: player;
    text: "128";
    position: 570 344;
    letter-size: 0.85 3.4;
    alignment: center;
    color: $text;
    shadow: 0;
  }

  speedo_unit {
    scope: player;
    text: "km/h";
    position: 570 376;
    letter-size: 0.235 1;
    alignment: center;
    color: $dim;
    shadow: 0;
  }

  speedo_gear {
    scope: player;
    text: "4";
    position: 570 391;
    letter-size: 0.376 1.6;
    alignment: center;
    color: $accent;
    shadow: 0;
  }

  @group car {
    @group car_back {
      piece: panel 1;
      piece-place: 384 372 128 58;
      piece-screen: 1920 1080;
      piece-settings: "color" $ground "corner" 8;

      speedo_car_back_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 380.6146 367.8815;
        text-size: 19.3125 24;
        color: $ground;
        font: 4;
      }

      speedo_car_back_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 495.7396 367.8815;
        text-size: 19.3125 24;
        color: $ground;
        font: 4;
      }

      speedo_car_back_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 380.6146 409.9556;
        text-size: 19.3125 24;
        color: $ground;
        font: 4;
      }

      speedo_car_back_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 495.7396 409.9556;
        text-size: 19.3125 24;
        color: $ground;
        font: 4;
      }

      speedo_car_back_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 389.5625 372;
        text-size: 116.875 58;
        color: $ground;
        font: 4;
      }

      speedo_car_back_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 384 378.9375;
        text-size: 128 44.125;
        color: $ground;
        font: 4;
      }
    }

    speedo_car_name {
      scope: player;
      text: "Sultan";
      position: 394 379;
      letter-size: 0.306 1.3;
      color: $text;
      shadow: 0;
    }

    speedo_lock {
      scope: player;
      text: "LD_BEAT:chit";
      position: 494 380;
      text-size: 9 11.2;
      color: $good;
      shadow: 0;
      font: 4;
    }

    speedo_fuel_label {
      text: "Fuel";
      position: 394 397;
      letter-size: 0.223 0.95;
      color: $dim;
      shadow: 0;
    }

    @group fuel {
      piece: bar 1;
      piece-place: 424 399 78 6;
      piece-screen: 1920 1080;
      piece-settings: "full" 71 "color" $fuel "background" $line "border" 0 "direction" "across";

      speedo_fuel_back {
        part: "bar_back";
        scope: player;
        text: "LD_SPAC:white";
        position: 424 399;
        text-size: 78 6;
        color: $line;
        font: 4;
      }

      speedo_fuel_fill {
        part: "bar_fill";
        scope: player;
        text: "LD_SPAC:white";
        position: 424 399;
        text-size: 55.38 6;
        color: $fuel;
        font: 4;
      }
    }

    speedo_engine_label {
      text: "Engine";
      position: 394 412;
      letter-size: 0.223 0.95;
      color: $dim;
      shadow: 0;
    }

    @group engine {
      piece: bar 1;
      piece-place: 424 414 78 6;
      piece-screen: 1920 1080;
      piece-settings: "full" 90 "color" $good "background" $line "border" 0 "direction" "across";

      speedo_engine_back {
        part: "bar_back";
        scope: player;
        text: "LD_SPAC:white";
        position: 424 414;
        text-size: 78 6;
        color: $line;
        font: 4;
      }

      speedo_engine_fill {
        part: "bar_fill";
        scope: player;
        text: "LD_SPAC:white";
        position: 424 414;
        text-size: 70.2 6;
        color: $good;
        font: 4;
      }
    }
  }
}
`;
