package com.campus.lifeapp;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(CampusAcademicPlugin.class);
        super.onCreate(savedInstanceState);
    }
}