/**
 * @description
 * A phone with nine apps and a clock, as text
 */
export const PHONE_SHEET = `@name "Phone";

@palette Phone {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #58D093FF;
  $case: #05070BFF;
  $a: #3D8BFFFF;
  $b: #F2A33AFF;
  $c: #A78BFAFF;
  $d: #E5645EFF;
  $e: #4CB6F0FF;
  $f: #F2C14EFF;
}

@group phone {
  @group case {
    piece: panel 1;
    piece-place: 474 150 134 284;
    piece-screen: 1920 1080;
    piece-settings: "color" $case "corner" 15;

    phone_case_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 467.8021 142.4556;
      text-size: 36.1875 45;
      color: $case;
      font: 4;
    }

    phone_case_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 577.6771 142.4556;
      text-size: 36.1875 45;
      color: $case;
      font: 4;
    }

    phone_case_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 467.8021 396.6037;
      text-size: 36.1875 45;
      color: $case;
      font: 4;
    }

    phone_case_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 577.6771 396.6037;
      text-size: 36.1875 45;
      color: $case;
      font: 4;
    }

    phone_case_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 484.875 150;
      text-size: 112.25 284;
      color: $case;
      font: 4;
    }

    phone_case_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 474 163.5;
      text-size: 134 257;
      color: $case;
      font: 4;
    }
  }

  @group screen {
    piece: panel 1;
    piece-place: 480 157.5 122 269;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 11;

    phone_screen_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 475.4271 151.9222;
      text-size: 26.4375 33;
      color: $ground;
      font: 4;
    }

    phone_screen_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 579.8021 151.9222;
      text-size: 26.4375 33;
      color: $ground;
      font: 4;
    }

    phone_screen_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 475.4271 399.137;
      text-size: 26.4375 33;
      color: $ground;
      font: 4;
    }

    phone_screen_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 579.8021 399.137;
      text-size: 26.4375 33;
      color: $ground;
      font: 4;
    }

    phone_screen_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 487.8125 157.5;
      text-size: 106.375 269;
      color: $ground;
      font: 4;
    }

    phone_screen_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 480 167.1875;
      text-size: 122 249.625;
      color: $ground;
      font: 4;
    }
  }

  phone_clock {
    text: "12:45";
    position: 541 172;
    letter-size: 0.768 3.2;
    alignment: center;
    color: $text;
    shadow: 0;
  }

  phone_day {
    text: "Saturday, 14 June";
    position: 541 202;
    letter-size: 0.223 0.95;
    alignment: center;
    color: $dim;
    shadow: 0;
  }

  @group app1 {
    @group app_back {
      piece: panel 1;
      piece-place: 489 221 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $accent "corner" 7;

      phone_app_back_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 486.0208 217.3889;
        text-size: 16.875 21;
        color: $accent;
        font: 4;
      }

      phone_app_back_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 505.7708 217.3889;
        text-size: 16.875 21;
        color: $accent;
        font: 4;
      }

      phone_app_back_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 486.0208 240.3074;
        text-size: 16.875 21;
        color: $accent;
        font: 4;
      }

      phone_app_back_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 505.7708 240.3074;
        text-size: 16.875 21;
        color: $accent;
        font: 4;
      }

      phone_app_back_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 493.8125 221;
        text-size: 21.375 37;
        color: $accent;
        font: 4;
      }

      phone_app_back_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 489 227;
        text-size: 31 25;
        color: $accent;
        font: 4;
      }
    }

    phone_app_icon {
      text: "LD_BEAT:up";
      position: 496.5 229.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name {
      text: "Maps";
      position: 504.5 260;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app2 {
    @group app_back_2 {
      piece: panel 1;
      piece-place: 525.5 221 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $d "corner" 7;

      phone_app_back_2_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 522.6875 217.3889;
        text-size: 16.875 21;
        color: $d;
        font: 4;
      }

      phone_app_back_2_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 542.4375 217.3889;
        text-size: 16.875 21;
        color: $d;
        font: 4;
      }

      phone_app_back_2_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 522.6875 240.3074;
        text-size: 16.875 21;
        color: $d;
        font: 4;
      }

      phone_app_back_2_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 542.4375 240.3074;
        text-size: 16.875 21;
        color: $d;
        font: 4;
      }

      phone_app_back_2_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 530.3125 221;
        text-size: 21.375 37;
        color: $d;
        font: 4;
      }

      phone_app_back_2_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 525.5 227;
        text-size: 31 25;
        color: $d;
        font: 4;
      }
    }

    phone_app_icon_2 {
      text: "hud:radar_girlfriend";
      position: 533 229.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_2 {
      text: "Dates";
      position: 541 260;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app3 {
    @group app_back_3 {
      piece: panel 1;
      piece-place: 562 221 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $line "corner" 7;

      phone_app_back_3_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 559.0208 217.3889;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_3_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 578.7708 217.3889;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_3_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 559.0208 240.3074;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_3_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 578.7708 240.3074;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_3_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 566.8125 221;
        text-size: 21.375 37;
        color: $line;
        font: 4;
      }

      phone_app_back_3_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 562 227;
        text-size: 31 25;
        color: $line;
        font: 4;
      }
    }

    phone_app_icon_3 {
      text: "hud:radar_cash";
      position: 569.5 229.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_3 {
      text: "Bank";
      position: 577.5 260;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app4 {
    @group app_back_4 {
      piece: panel 1;
      piece-place: 489 272 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $line "corner" 7;

      phone_app_back_4_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 486.0208 268.4111;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_4_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 505.7708 268.4111;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_4_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 486.0208 291.3296;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_4_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 505.7708 291.3296;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_4_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 493.8125 272;
        text-size: 21.375 37;
        color: $line;
        font: 4;
      }

      phone_app_back_4_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 489 278;
        text-size: 31 25;
        color: $line;
        font: 4;
      }
    }

    phone_app_icon_4 {
      text: "hud:radar_propertyG";
      position: 496.5 280.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_4 {
      text: "Home";
      position: 504.5 311;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app5 {
    @group app_back_5 {
      piece: panel 1;
      piece-place: 525.5 272 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $b "corner" 7;

      phone_app_back_5_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 522.6875 268.4111;
        text-size: 16.875 21;
        color: $b;
        font: 4;
      }

      phone_app_back_5_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 542.4375 268.4111;
        text-size: 16.875 21;
        color: $b;
        font: 4;
      }

      phone_app_back_5_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 522.6875 291.3296;
        text-size: 16.875 21;
        color: $b;
        font: 4;
      }

      phone_app_back_5_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 542.4375 291.3296;
        text-size: 16.875 21;
        color: $b;
        font: 4;
      }

      phone_app_back_5_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 530.3125 272;
        text-size: 21.375 37;
        color: $b;
        font: 4;
      }

      phone_app_back_5_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 525.5 278;
        text-size: 31 25;
        color: $b;
        font: 4;
      }
    }

    phone_app_icon_5 {
      text: "hud:radar_truck";
      position: 533 280.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_5 {
      text: "Jobs";
      position: 541 311;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app6 {
    @group app_back_6 {
      piece: panel 1;
      piece-place: 562 272 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $c "corner" 7;

      phone_app_back_6_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 559.0208 268.4111;
        text-size: 16.875 21;
        color: $c;
        font: 4;
      }

      phone_app_back_6_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 578.7708 268.4111;
        text-size: 16.875 21;
        color: $c;
        font: 4;
      }

      phone_app_back_6_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 559.0208 291.3296;
        text-size: 16.875 21;
        color: $c;
        font: 4;
      }

      phone_app_back_6_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 578.7708 291.3296;
        text-size: 16.875 21;
        color: $c;
        font: 4;
      }

      phone_app_back_6_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 566.8125 272;
        text-size: 21.375 37;
        color: $c;
        font: 4;
      }

      phone_app_back_6_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 562 278;
        text-size: 31 25;
        color: $c;
        font: 4;
      }
    }

    phone_app_icon_6 {
      text: "hud:radar_race";
      position: 569.5 280.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_6 {
      text: "Races";
      position: 577.5 311;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app7 {
    @group app_back_7 {
      piece: panel 1;
      piece-place: 489 323 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $e "corner" 7;

      phone_app_back_7_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 486.0208 319.4333;
        text-size: 16.875 21;
        color: $e;
        font: 4;
      }

      phone_app_back_7_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 505.7708 319.4333;
        text-size: 16.875 21;
        color: $e;
        font: 4;
      }

      phone_app_back_7_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 486.0208 342.3519;
        text-size: 16.875 21;
        color: $e;
        font: 4;
      }

      phone_app_back_7_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 505.7708 342.3519;
        text-size: 16.875 21;
        color: $e;
        font: 4;
      }

      phone_app_back_7_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 493.8125 323;
        text-size: 21.375 37;
        color: $e;
        font: 4;
      }

      phone_app_back_7_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 489 329;
        text-size: 31 25;
        color: $e;
        font: 4;
      }
    }

    phone_app_icon_7 {
      text: "hud:radar_dateFood";
      position: 496.5 331.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_7 {
      text: "Food";
      position: 504.5 362;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app8 {
    @group app_back_8 {
      piece: panel 1;
      piece-place: 525.5 323 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $line "corner" 7;

      phone_app_back_8_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 522.6875 319.4333;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_8_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 542.4375 319.4333;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_8_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 522.6875 342.3519;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_8_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 542.4375 342.3519;
        text-size: 16.875 21;
        color: $line;
        font: 4;
      }

      phone_app_back_8_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 530.3125 323;
        text-size: 21.375 37;
        color: $line;
        font: 4;
      }

      phone_app_back_8_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 525.5 329;
        text-size: 31 25;
        color: $line;
        font: 4;
      }
    }

    phone_app_icon_8 {
      text: "hud:radar_modGarage";
      position: 533 331.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_8 {
      text: "Garage";
      position: 541 362;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group app9 {
    @group app_back_9 {
      piece: panel 1;
      piece-place: 562 323 31 37;
      piece-screen: 1920 1080;
      piece-settings: "color" $a "corner" 7;

      phone_app_back_9_top_left {
        part: "panel_top_left";
        text: "LD_BEAT:chit";
        position: 559.0208 319.4333;
        text-size: 16.875 21;
        color: $a;
        font: 4;
      }

      phone_app_back_9_top_right {
        part: "panel_top_right";
        text: "LD_BEAT:chit";
        position: 578.7708 319.4333;
        text-size: 16.875 21;
        color: $a;
        font: 4;
      }

      phone_app_back_9_bottom_left {
        part: "panel_bottom_left";
        text: "LD_BEAT:chit";
        position: 559.0208 342.3519;
        text-size: 16.875 21;
        color: $a;
        font: 4;
      }

      phone_app_back_9_bottom_right {
        part: "panel_bottom_right";
        text: "LD_BEAT:chit";
        position: 578.7708 342.3519;
        text-size: 16.875 21;
        color: $a;
        font: 4;
      }

      phone_app_back_9_fill {
        part: "panel_fill";
        text: "LD_SPAC:white";
        position: 566.8125 323;
        text-size: 21.375 37;
        color: $a;
        font: 4;
      }

      phone_app_back_9_sides {
        part: "panel_sides";
        text: "LD_SPAC:white";
        position: 562 329;
        text-size: 31 25;
        color: $a;
        font: 4;
      }
    }

    phone_app_icon_9 {
      text: "hud:radar_police";
      position: 569.5 331.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
      selectable: true;
    }

    phone_app_name_9 {
      text: "Police";
      position: 577.5 362;
      letter-size: 0.188 0.8;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group answer {
    piece: button 1;
    piece-place: 489 387 50 27;
    piece-screen: 1920 1080;
    piece-settings: "text" "Call" "text-color" $case "color" $accent "corner" 7;

    phone_answer_top_left {
      part: "button_top_left";
      text: "LD_BEAT:chit";
      position: 486.0208 383.3148;
      text-size: 16.875 21;
      color: $accent;
      font: 4;
    }

    phone_answer_top_right {
      part: "button_top_right";
      text: "LD_BEAT:chit";
      position: 524.7708 383.3148;
      text-size: 16.875 21;
      color: $accent;
      font: 4;
    }

    phone_answer_bottom_left {
      part: "button_bottom_left";
      text: "LD_BEAT:chit";
      position: 486.0208 396.6926;
      text-size: 16.875 21;
      color: $accent;
      font: 4;
    }

    phone_answer_bottom_right {
      part: "button_bottom_right";
      text: "LD_BEAT:chit";
      position: 524.7708 396.6926;
      text-size: 16.875 21;
      color: $accent;
      font: 4;
    }

    phone_answer_fill {
      part: "button_fill";
      text: "LD_SPAC:white";
      position: 493.8125 387;
      text-size: 40.375 27;
      color: $accent;
      font: 4;
    }

    phone_answer_sides {
      part: "button_sides";
      text: "LD_SPAC:white";
      position: 489 393;
      text-size: 50 15;
      color: $accent;
      font: 4;
    }

    phone_answer_label {
      part: "button_label";
      text: "Call";
      position: 514 394.375;
      letter-size: 0.3 1.2;
      text-size: 15.75 50;
      alignment: center;
      color: $case;
      shadow: 0;
      selectable: true;
    }
  }

  @group hang_up {
    piece: button 1;
    piece-place: 543 387 50 27;
    piece-screen: 1920 1080;
    piece-settings: "text" "Close" "text-color" $text "color" $raised "corner" 7;

    phone_hang_up_top_left {
      part: "button_top_left";
      text: "LD_BEAT:chit";
      position: 540.0208 383.3148;
      text-size: 16.875 21;
      color: $raised;
      font: 4;
    }

    phone_hang_up_top_right {
      part: "button_top_right";
      text: "LD_BEAT:chit";
      position: 578.7708 383.3148;
      text-size: 16.875 21;
      color: $raised;
      font: 4;
    }

    phone_hang_up_bottom_left {
      part: "button_bottom_left";
      text: "LD_BEAT:chit";
      position: 540.0208 396.6926;
      text-size: 16.875 21;
      color: $raised;
      font: 4;
    }

    phone_hang_up_bottom_right {
      part: "button_bottom_right";
      text: "LD_BEAT:chit";
      position: 578.7708 396.6926;
      text-size: 16.875 21;
      color: $raised;
      font: 4;
    }

    phone_hang_up_fill {
      part: "button_fill";
      text: "LD_SPAC:white";
      position: 547.8125 387;
      text-size: 40.375 27;
      color: $raised;
      font: 4;
    }

    phone_hang_up_sides {
      part: "button_sides";
      text: "LD_SPAC:white";
      position: 543 393;
      text-size: 50 15;
      color: $raised;
      font: 4;
    }

    phone_hang_up_label {
      part: "button_label";
      text: "Close";
      position: 568 394.375;
      letter-size: 0.3 1.2;
      text-size: 15.75 50;
      alignment: center;
      color: $text;
      shadow: 0;
      selectable: true;
    }
  }
}
`;
