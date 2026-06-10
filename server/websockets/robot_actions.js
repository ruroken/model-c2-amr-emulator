// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
robot_actions = {
  '#gripper_open': `
<root main_tree_to_execute = "GripperAction" >
  <BehaviorTree ID="GripperAction">
    <MoveToPose name="Open Gripper" move_group="gripper" pose_name="open" planning_time="1.0"/>
  </BehaviorTree>
</root>
`,

  '#gripper_close': `
<root main_tree_to_execute = "GripperAction" >
  <BehaviorTree ID="GripperAction">
    <MoveToPose name="Close Gripper" move_group="gripper" pose_name="closed" planning_time="1.0"/>
  </BehaviorTree>
</root>
`,

  '#arm_fold': `
<root main_tree_to_execute = "ArmAction" >
  <BehaviorTree ID="ArmAction">
    <SequenceStar name="root_sequence">
      <Fallback name="Fold Arm">
        <IsInPose move_group="arm_gripper" pose_name="folded"/>
        <Sequence>
          <RetryUntilSuccessful num_attempts="3">
            <MoveToPose name="Prefold Arm" move_group="arm_gripper" pose_name="prefold" planner="BiTRRT" planning_time="15.0" planning_attempts="5"/>
          </RetryUntilSuccessful>
          <RetryUntilSuccessful num_attempts="3">
              <MoveToPose name="Fold Arm" move_group="arm_gripper" pose_name="folded" planner="RRT" planning_time="10.0" planning_attempts="5"/>
          </RetryUntilSuccessful>
        </Sequence>
      </Fallback>
    </SequenceStar>
  </BehaviorTree>
</root>
`,

  '#arm_unfold': `
<root main_tree_to_execute = "ArmAction" >
  <BehaviorTree ID="ArmAction">
    <SequenceStar name="root_sequence">
      <RetryUntilSuccessful num_attempts="3">
        <MoveToPose name="Fold Arm" move_group="arm_gripper" pose_name="unfolded" planner="PRM" planning_time="20.0" planning_attempts="5"/>
      </RetryUntilSuccessful>
    </SequenceStar>
    </BehaviorTree>
</root>
`,

  '#display_message_1': `
<root main_tree_to_execute = "DisplayMessage" >
  <BehaviorTree ID="DisplayMessage">
    <DisplayMessage name="Display Message" line1="R2.1" line2="Welcome!" line3="Demo 1" color1="red" color2="green" color3="blue" icon="skull" duration="5" align="center"/>
  </BehaviorTree>
</root>
`,

  '#display_message_2': `
<root main_tree_to_execute = "DisplayMessage" >
  <BehaviorTree ID="DisplayMessage">
    <DisplayMessage name="Display Message" line1="Attention" line2="This is a test" line3="Demo 2 from Cloud Connect" color1="red" color2="blue" color3="green" duration="5" align="center"/>
  </BehaviorTree>
</root>
`,

  '#display_message_3': `
<root main_tree_to_execute = "DisplayIcon" >
  <BehaviorTree ID="DisplayIcon">
    <DisplayIcon name="Display Icon" text="Icon Demo" text_color="red" icon_color="green" icon="skull" duration="5"/>
  </BehaviorTree>
</root>
`,

  '#play_text_1': `
<root main_tree_to_execute = "PlaySound" >
  <BehaviorTree ID="PlaySound">
    <SayMessage name="Say Message" text="Hello. I am R2 robot."/>
  </BehaviorTree>
</root>
`,

  '#play_text_2': `
<root main_tree_to_execute = "PlaySound" >
  <BehaviorTree ID="PlaySound">
    <SayMessage name="Say Message" text="Welcome!"/>
  </BehaviorTree>
</root>
`,

  '#play_text_3': `
<root main_tree_to_execute = "PlaySound" >
  <BehaviorTree ID="PlaySound">
    <SayMessage name="Say Message" text="How are you doing?"/>
  </BehaviorTree>
</root>
`,

'#play_text_4': `
<root main_tree_to_execute = "PlaySound" >
  <BehaviorTree ID="PlaySound">
    <SayMessage name="Say Message" text="Hello Perr, we are happy to see you today!"/>
  </BehaviorTree>
</root>
`,

  '#play_sound_1': `
<root main_tree_to_execute = "PlaySound" >
  <BehaviorTree ID="PlaySound">
    <PlayAudio name="Play Audio" file="FX1.wav"/>
  </BehaviorTree>
</root>
`,

  '#play_sound_2': `
<root main_tree_to_execute = "PlaySound" >
  <BehaviorTree ID="PlaySound">
    <PlayAudio name="Play Audio" file="lets_rock.wav"/>
  </BehaviorTree>
</root>
`,

  '#play_sound_3': `
<root main_tree_to_execute = "PlaySound" >
  <BehaviorTree ID="PlaySound">
    <PlayAudio name="Play Audio" file="FX3.wav"/>
  </BehaviorTree>
</root>
`,

  '#realsense_straight': `
<root main_tree_to_execute = "Realsense Tilt" >
  <BehaviorTree ID="Realsense Tilt">
    <MoveToPose name="Tilt Realsense Straight" move_group="realsense" pose_name="straight" planning_time="3.0"/>
  </BehaviorTree>
</root>
`,

  '#realsense_down27': `
<root main_tree_to_execute = "Realsense Tilt" >
  <BehaviorTree ID="Realsense Tilt">
    <MoveToPose name="Tilt Realsense Down 27" move_group="realsense" pose_name="down27" planning_time="3.0"/>
  </BehaviorTree>
</root>
`,

  '#realsense_down45': `
<root main_tree_to_execute = "Realsense Tilt" >
  <BehaviorTree ID="Realsense Tilt">
    <MoveToPose name="Tilt Realsense Down 45" move_group="realsense" pose_name="down45" planning_time="3.0"/>
  </BehaviorTree>
</root>
`,

'#realsense_take_picture': `
<root main_tree_to_execute = "Realsense Take Picture" >
  <BehaviorTree ID="Realsense Take Picture">
    <TakePicture tag="Picture from Manual Control"/>
  </BehaviorTree>
</root>
`,

'#arm_pickup1' : `
<root main_tree_to_execute = "Arm Position" >
  <BehaviorTree ID="Arm Position">
    <SequenceStar name="root_sequence">
      <Fallback name="Pickup pose">
        <IsInPose move_group="arm" pose_name="pickup1"/>
        <Sequence>
          <MoveToPose name="Position Arm for Pick Up 1" move_group="arm" pose_name="pickup1" planner="BiTRRT" planning_time="10.0"/>
        </Sequence>
      </Fallback>
    </SequenceStar>
  </BehaviorTree>
</root>
`,

'#arm_pickup2' : `
<root main_tree_to_execute = "Arm Position" >
  <BehaviorTree ID="Arm Position">
    <SequenceStar name="root_sequence">
      <Fallback name="Pickup pose">
        <IsInPose move_group="arm" pose_name="pickup2"/>
        <Sequence>
          <MoveToPose name="Position Arm for Pick Up 2" move_group="arm" pose_name="pickup2" planner="BiTRRT" planning_time="10.0"/>
        </Sequence>
      </Fallback>
    </SequenceStar>
  </BehaviorTree>
</root>
`,

'#arm_pickup3' : `
<root main_tree_to_execute = "Arm Position" >
  <BehaviorTree ID="Arm Position">
    <SequenceStar name="root_sequence">
      <Fallback name="Pickup pose">
        <IsInPose move_group="arm" pose_name="pickup3"/>
        <Sequence>
          <MoveToPose name="Position Arm for Pick Up 3" move_group="arm" pose_name="pickup3" planner="BiTRRT" planning_time="10.0"/>
        </Sequence>
      </Fallback>
    </SequenceStar>
  </BehaviorTree>
</root>
`,

'#arm_carry1' : `
<root main_tree_to_execute = "Arm Position" >
  <BehaviorTree ID="Arm Position">
    <SequenceStar name="root_sequence">
      <Fallback name="Carry pose">
        <IsInPose move_group="arm" pose_name="carry1"/>
        <Sequence>
          <MoveToPose name="Position Arm for carry 1" move_group="arm" pose_name="carry1" planner="BiTRRT" planning_time="10.0"/>
        </Sequence>
      </Fallback>
    </SequenceStar>
  </BehaviorTree>
</root>
`,

'#arm_carry2' : `
<root main_tree_to_execute = "Arm Position" >
  <BehaviorTree ID="Arm Position">
    <SequenceStar name="root_sequence">
      <Fallback name="Carry pose">
        <IsInPose move_group="arm" pose_name="carry2"/>
        <Sequence>
          <MoveToPose name="Position Arm for carry 2" move_group="arm" pose_name="carry2" planner="BiTRRT" planning_time="10.0"/>
        </Sequence>
      </Fallback>
    </SequenceStar>
  </BehaviorTree>
</root>
`,
}

module.exports = robot_actions;