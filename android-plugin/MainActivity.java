package com.campus.lifeapp;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CampusAcademicPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
