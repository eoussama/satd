/**
 * @description
 * An inventory of 16 slots, to use, give and drop what is in them, as text
 */
export const INVENTORY_SHEET = `@name "Inventory";

@palette Inventory {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #58D093FF;
  $ink: #10201AFF;
}

@group inventory {
  @group card {
    piece: panel 1;
    piece-place: 138 123 364 266;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 10;

    inventory_card_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 133.8021 117.9926;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    inventory_card_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 481.6771 117.9926;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    inventory_card_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 133.8021 363.8889;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    inventory_card_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 481.6771 363.8889;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    inventory_card_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 145.0625 123;
      text-size: 349.875 266;
      color: $ground;
      font: 4;
    }

    inventory_card_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 138 131.75;
      text-size: 364 248.5;
      color: $ground;
      font: 4;
    }
  }

  inventory_title {
    text: "Inventory";
    position: 154 135;
    letter-size: 0.446 1.9;
    color: $text;
    shadow: 0;
  }

  inventory_weight {
    scope: player;
    text: "12.4 of 20 kg";
    position: 346 139;
    letter-size: 0.247 1.05;
    alignment: right;
    color: $dim;
    shadow: 0;
  }

  @group weight_bar {
    piece: bar 1;
    piece-place: 154 158 192 5;
    piece-screen: 1920 1080;
    piece-settings: "full" 62 "color" $accent "background" $raised "border" 0 "direction" "across";

    inventory_weight_bar_back {
      part: "bar_back";
      scope: player;
      text: "LD_SPAC:white";
      position: 154 158;
      text-size: 192 5;
      color: $raised;
      font: 4;
    }

    inventory_weight_bar_fill {
      part: "bar_fill";
      scope: player;
      text: "LD_SPAC:white";
      position: 154 158;
      text-size: 119.04 5;
      color: $accent;
      font: 4;
    }
  }

  @group slot1 {
    inventory_slot_back {
      position: 155.5 173.5;
      letter-size: 0 4.888889;
      text-size: 197.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon {
      scope: player;
      text: "hud:radar_burgerShot";
      position: 168.5 179;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name {
      scope: player;
      text: "Burger";
      position: 176.5 205;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $dim;
      shadow: 0;
    }

    inventory_slot_count {
      scope: player;
      text: "3";
      position: 195 175;
      letter-size: 0.212 0.9;
      alignment: right;
      color: $text;
      shadow: 0;
    }
  }

  @group slot2 {
    inventory_slot_back_2 {
      position: 204.5 173.5;
      letter-size: 0 4.888889;
      text-size: 246.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon_2 {
      scope: player;
      text: "hud:radar_dateDrink";
      position: 217.5 179;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name_2 {
      scope: player;
      text: "Water";
      position: 225.5 205;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $dim;
      shadow: 0;
    }

    inventory_slot_count_2 {
      scope: player;
      text: "2";
      position: 244 175;
      letter-size: 0.212 0.9;
      alignment: right;
      color: $text;
      shadow: 0;
    }
  }

  @group slot3 {
    inventory_slot_back_3 {
      position: 253.5 173.5;
      letter-size: 0 4.888889;
      text-size: 295.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon_3 {
      scope: player;
      text: "hud:radar_hostpital";
      position: 266.5 179;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name_3 {
      scope: player;
      text: "First aid";
      position: 274.5 205;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $text;
      shadow: 0;
    }

    @group chosen {
      piece: frame 1;
      piece-place: 251 170.8 47 49.4;
      piece-screen: 1920 1080;
      piece-settings: "color" $accent "thickness" 1;

      inventory_chosen_top {
        part: "frame_top";
        scope: player;
        text: "LD_SPAC:white";
        position: 251 170.8;
        text-size: 47 0.83;
        color: $accent;
        font: 4;
      }

      inventory_chosen_bottom {
        part: "frame_bottom";
        scope: player;
        text: "LD_SPAC:white";
        position: 251 219.365;
        text-size: 47 0.835;
        color: $accent;
        font: 4;
      }

      inventory_chosen_left {
        part: "frame_left";
        scope: player;
        text: "LD_SPAC:white";
        position: 251 171.63;
        text-size: 0.666 47.735;
        color: $accent;
        font: 4;
      }

      inventory_chosen_right {
        part: "frame_right";
        scope: player;
        text: "LD_SPAC:white";
        position: 297.333 171.63;
        text-size: 0.667 47.735;
        color: $accent;
        font: 4;
      }
    }
  }

  @group slot4 {
    inventory_slot_back_4 {
      position: 302.5 173.5;
      letter-size: 0 4.888889;
      text-size: 344.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group slot5 {
    inventory_slot_back_5 {
      position: 155.5 225;
      letter-size: 0 4.888889;
      text-size: 197.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon_4 {
      scope: player;
      text: "hud:radar_modGarage";
      position: 168.5 230.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name_4 {
      scope: player;
      text: "Toolkit";
      position: 176.5 256.5;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group slot6 {
    inventory_slot_back_6 {
      position: 204.5 225;
      letter-size: 0 4.888889;
      text-size: 246.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon_5 {
      scope: player;
      text: "hud:radar_ammugun";
      position: 217.5 230.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name_5 {
      scope: player;
      text: "Pistol";
      position: 225.5 256.5;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group slot7 {
    inventory_slot_back_7 {
      position: 253.5 225;
      letter-size: 0 4.888889;
      text-size: 295.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon_6 {
      scope: player;
      text: "hud:radar_tshirt";
      position: 266.5 230.5;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name_6 {
      scope: player;
      text: "Jacket";
      position: 274.5 256.5;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group slot8 {
    inventory_slot_back_8 {
      position: 302.5 225;
      letter-size: 0 4.888889;
      text-size: 344.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group slot9 {
    inventory_slot_back_9 {
      position: 155.5 276.5;
      letter-size: 0 4.888889;
      text-size: 197.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon_7 {
      scope: player;
      text: "hud:radar_cash";
      position: 168.5 282;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name_7 {
      scope: player;
      text: "Cash bag";
      position: 176.5 308;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group slot10 {
    inventory_slot_back_10 {
      position: 204.5 276.5;
      letter-size: 0 4.888889;
      text-size: 246.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group slot11 {
    inventory_slot_back_11 {
      position: 253.5 276.5;
      letter-size: 0 4.888889;
      text-size: 295.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group slot12 {
    inventory_slot_back_12 {
      position: 302.5 276.5;
      letter-size: 0 4.888889;
      text-size: 344.5 33;
      use-box: true;
      box-color: $raised;
      shadow: 0;
      selectable: true;
    }

    inventory_slot_icon_8 {
      scope: player;
      text: "hud:radar_propertyG";
      position: 315.5 282;
      text-size: 16 20;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_slot_name_8 {
      scope: player;
      text: "House key";
      position: 323.5 308;
      letter-size: 0.2 0.85;
      alignment: center;
      color: $dim;
      shadow: 0;
    }
  }

  @group slot13 {
    inventory_slot_back_13 {
      position: 155.5 328;
      letter-size: 0 4.888889;
      text-size: 197.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group slot14 {
    inventory_slot_back_14 {
      position: 204.5 328;
      letter-size: 0 4.888889;
      text-size: 246.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group slot15 {
    inventory_slot_back_15 {
      position: 253.5 328;
      letter-size: 0 4.888889;
      text-size: 295.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group slot16 {
    inventory_slot_back_16 {
      position: 302.5 328;
      letter-size: 0 4.888889;
      text-size: 344.5 33;
      use-box: true;
      box-color: $raised 130;
      shadow: 0;
      selectable: true;
    }
  }

  @group details {
    inventory_details_back {
      position: 361.5 136.5;
      letter-size: 0 26.444445;
      text-size: 486.5 0;
      use-box: true;
      box-color: $raised;
      shadow: 0;
    }

    inventory_big_icon {
      scope: player;
      text: "hud:radar_hostpital";
      position: 408 149;
      text-size: 32 40;
      color: #FFFFFFFF;
      shadow: 0;
      font: 4;
    }

    inventory_name {
      scope: player;
      text: "First aid";
      position: 424 199;
      letter-size: 0.376 1.6;
      alignment: center;
      color: $text;
      shadow: 0;
    }

    inventory_kind {
      scope: player;
      text: "Medical, 0.8 kg";
      position: 424 218;
      letter-size: 0.223 0.95;
      alignment: center;
      color: $accent;
      shadow: 0;
    }

    inventory_about {
      scope: player;
      text: "Gives back half of your~n~health. Takes four seconds,~n~and you cannot run.";
      position: 370 238;
      letter-size: 0.223 0.95;
      text-size: 486 10;
      color: $dim;
      shadow: 0;
    }

    @group use {
      piece: button 1;
      piece-place: 370 286 108 25;
      piece-screen: 1920 1080;
      piece-settings: "text" "Use" "text-color" $ink "color" $accent "corner" 5;

      inventory_use_top_left {
        part: "button_top_left";
        text: "LD_BEAT:chit";
        position: 367.8333 283.5148;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      inventory_use_top_right {
        part: "button_top_right";
        text: "LD_BEAT:chit";
        position: 467.8333 283.5148;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      inventory_use_bottom_left {
        part: "button_bottom_left";
        text: "LD_BEAT:chit";
        position: 367.8333 298.4037;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      inventory_use_bottom_right {
        part: "button_bottom_right";
        text: "LD_BEAT:chit";
        position: 467.8333 298.4037;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      inventory_use_fill {
        part: "button_fill";
        text: "LD_SPAC:white";
        position: 373.3125 286;
        text-size: 101.375 25;
        color: $accent;
        font: 4;
      }

      inventory_use_sides {
        part: "button_sides";
        text: "LD_SPAC:white";
        position: 370 290.125;
        text-size: 108 16.75;
        color: $accent;
        font: 4;
      }

      inventory_use_label {
        part: "button_label";
        text: "Use";
        position: 424 292.375;
        letter-size: 0.3 1.2;
        text-size: 14.9375 108;
        alignment: center;
        color: $ink;
        shadow: 0;
        selectable: true;
      }
    }

    @group give {
      piece: button 1;
      piece-place: 370 315 108 25;
      piece-screen: 1920 1080;
      piece-settings: "text" "Give" "text-color" $text "color" $line "corner" 5;

      inventory_give_top_left {
        part: "button_top_left";
        text: "LD_BEAT:chit";
        position: 367.8333 312.5519;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_give_top_right {
        part: "button_top_right";
        text: "LD_BEAT:chit";
        position: 467.8333 312.5519;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_give_bottom_left {
        part: "button_bottom_left";
        text: "LD_BEAT:chit";
        position: 367.8333 327.4407;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_give_bottom_right {
        part: "button_bottom_right";
        text: "LD_BEAT:chit";
        position: 467.8333 327.4407;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_give_fill {
        part: "button_fill";
        text: "LD_SPAC:white";
        position: 373.3125 315;
        text-size: 101.375 25;
        color: $line;
        font: 4;
      }

      inventory_give_sides {
        part: "button_sides";
        text: "LD_SPAC:white";
        position: 370 319.125;
        text-size: 108 16.75;
        color: $line;
        font: 4;
      }

      inventory_give_label {
        part: "button_label";
        text: "Give";
        position: 424 321.375;
        letter-size: 0.3 1.2;
        text-size: 14.9375 108;
        alignment: center;
        color: $text;
        shadow: 0;
        selectable: true;
      }
    }

    @group drop {
      piece: button 1;
      piece-place: 370 344 108 25;
      piece-screen: 1920 1080;
      piece-settings: "text" "Drop" "text-color" $text "color" $line "corner" 5;

      inventory_drop_top_left {
        part: "button_top_left";
        text: "LD_BEAT:chit";
        position: 367.8333 341.5889;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_drop_top_right {
        part: "button_top_right";
        text: "LD_BEAT:chit";
        position: 467.8333 341.5889;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_drop_bottom_left {
        part: "button_bottom_left";
        text: "LD_BEAT:chit";
        position: 367.8333 356.4778;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_drop_bottom_right {
        part: "button_bottom_right";
        text: "LD_BEAT:chit";
        position: 467.8333 356.4778;
        text-size: 12 15;
        color: $line;
        font: 4;
      }

      inventory_drop_fill {
        part: "button_fill";
        text: "LD_SPAC:white";
        position: 373.3125 344;
        text-size: 101.375 25;
        color: $line;
        font: 4;
      }

      inventory_drop_sides {
        part: "button_sides";
        text: "LD_SPAC:white";
        position: 370 348.125;
        text-size: 108 16.75;
        color: $line;
        font: 4;
      }

      inventory_drop_label {
        part: "button_label";
        text: "Drop";
        position: 424 350.375;
        letter-size: 0.3 1.2;
        text-size: 14.9375 108;
        alignment: center;
        color: $text;
        shadow: 0;
        selectable: true;
      }
    }
  }
}
`;
