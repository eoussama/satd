/**
 * @description
 * A card to log in or to create an account, as text
 */
export const LOGIN_SHEET = `@name "Login";

@palette Login {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #3D8BFFFF;
  $ink: #FFFFFFFF;
  $good: #58D093FF;
}

@group login {
  @group card {
    piece: panel 1;
    piece-place: 212 104 216 236;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 10;

    login_card_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 207.8021 98.9111;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    login_card_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 407.6771 98.9111;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    login_card_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 207.8021 314.9407;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    login_card_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 407.6771 314.9407;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    login_card_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 219.0625 104;
      text-size: 201.875 236;
      color: $ground;
      font: 4;
    }

    login_card_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 212 112.75;
      text-size: 216 218.5;
      color: $ground;
      font: 4;
    }
  }

  @group mark {
    piece: panel 1;
    piece-place: 302 90 36 45;
    piece-screen: 1920 1080;
    piece-settings: "color" $accent "corner" 10;

    login_mark_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 297.8021 84.8074;
      text-size: 24.1875 30;
      color: $accent;
      font: 4;
    }

    login_mark_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 317.6771 84.8074;
      text-size: 24.1875 30;
      color: $accent;
      font: 4;
    }

    login_mark_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 297.8021 110.0222;
      text-size: 24.1875 30;
      color: $accent;
      font: 4;
    }

    login_mark_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 317.6771 110.0222;
      text-size: 24.1875 30;
      color: $accent;
      font: 4;
    }

    login_mark_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 309.0625 90;
      text-size: 21.875 45;
      color: $accent;
      font: 4;
    }

    login_mark_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 302 98.75;
      text-size: 36 27.5;
      color: $accent;
      font: 4;
    }
  }

  login_mark_letter {
    text: "RP";
    position: 320 103;
    letter-size: 0.494 1.9;
    alignment: center;
    color: $ink;
    shadow: 0;
  }

  login_title {
    text: "Welcome back";
    position: 320 145;
    letter-size: 0.446 1.9;
    alignment: center;
    color: $text;
    shadow: 0;
  }

  login_player {
    scope: player;
    text: "Mia_Torres";
    position: 320 166;
    letter-size: 0.247 1.05;
    alignment: center;
    color: $accent;
    shadow: 0;
  }

  login_password_label {
    text: "Password";
    position: 230 188;
    letter-size: 0.223 0.95;
    color: $dim;
    shadow: 0;
  }

  @group field {
    piece: panel 1;
    piece-place: 230 200 180 26;
    piece-screen: 1920 1080;
    piece-settings: "color" $raised "corner" 5;

    login_field_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 227.8333 197.6481;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_field_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 399.8333 197.6481;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_field_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 227.8333 213.3667;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_field_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 399.8333 213.3667;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_field_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 233.3125 200;
      text-size: 173.375 26;
      color: $raised;
      font: 4;
    }

    login_field_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 230 204.125;
      text-size: 180 17.75;
      color: $raised;
      font: 4;
    }
  }

  login_password {
    text: "Click here to type it";
    position: 240 207;
    letter-size: 0.247 1.05;
    text-size: 400 12;
    color: $dim;
    shadow: 0;
    selectable: true;
  }

  @group enter {
    piece: button 1;
    piece-place: 230 238 180 26;
    piece-screen: 1920 1080;
    piece-settings: "text" "Log in" "text-color" $ink "color" $accent "corner" 5;

    login_enter_top_left {
      part: "button_top_left";
      text: "LD_BEAT:chit";
      position: 227.8333 235.3963;
      text-size: 12 15;
      color: $accent;
      font: 4;
    }

    login_enter_top_right {
      part: "button_top_right";
      text: "LD_BEAT:chit";
      position: 399.8333 235.3963;
      text-size: 12 15;
      color: $accent;
      font: 4;
    }

    login_enter_bottom_left {
      part: "button_bottom_left";
      text: "LD_BEAT:chit";
      position: 227.8333 251.5296;
      text-size: 12 15;
      color: $accent;
      font: 4;
    }

    login_enter_bottom_right {
      part: "button_bottom_right";
      text: "LD_BEAT:chit";
      position: 399.8333 251.5296;
      text-size: 12 15;
      color: $accent;
      font: 4;
    }

    login_enter_fill {
      part: "button_fill";
      text: "LD_SPAC:white";
      position: 233.3125 238;
      text-size: 173.375 26;
      color: $accent;
      font: 4;
    }

    login_enter_sides {
      part: "button_sides";
      text: "LD_SPAC:white";
      position: 230 242.125;
      text-size: 180 17.75;
      color: $accent;
      font: 4;
    }

    login_enter_label {
      part: "button_label";
      text: "Log in";
      position: 320 244.875;
      letter-size: 0.3 1.2;
      text-size: 15.375 180;
      alignment: center;
      color: $ink;
      shadow: 0;
      selectable: true;
    }
  }

  @group register {
    piece: button 1;
    piece-place: 230 270 180 26;
    piece-screen: 1920 1080;
    piece-settings: "text" "Create an account" "text-color" $text "color" $raised "corner" 5;

    login_register_top_left {
      part: "button_top_left";
      text: "LD_BEAT:chit";
      position: 227.8333 267.337;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_register_top_right {
      part: "button_top_right";
      text: "LD_BEAT:chit";
      position: 399.8333 267.337;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_register_bottom_left {
      part: "button_bottom_left";
      text: "LD_BEAT:chit";
      position: 227.8333 283.4704;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_register_bottom_right {
      part: "button_bottom_right";
      text: "LD_BEAT:chit";
      position: 399.8333 283.4704;
      text-size: 12 15;
      color: $raised;
      font: 4;
    }

    login_register_fill {
      part: "button_fill";
      text: "LD_SPAC:white";
      position: 233.3125 270;
      text-size: 173.375 26;
      color: $raised;
      font: 4;
    }

    login_register_sides {
      part: "button_sides";
      text: "LD_SPAC:white";
      position: 230 274.125;
      text-size: 180 17.75;
      color: $raised;
      font: 4;
    }

    login_register_label {
      part: "button_label";
      text: "Create an account";
      position: 320 276.875;
      letter-size: 0.3 1.2;
      text-size: 15.375 180;
      alignment: center;
      color: $text;
      shadow: 0;
      selectable: true;
    }
  }

  login_online_dot {
    text: "LD_BEAT:chit";
    position: 262 309;
    text-size: 9 11.2;
    color: $good;
    shadow: 0;
    font: 4;
  }

  login_online {
    text: "48 of 100 players online";
    position: 273 309;
    letter-size: 0.223 0.95;
    color: $dim;
    shadow: 0;
  }
}
`;
